use axum::{Json, extract::State};
use chrono::{Days, NaiveDate, Utc};
use serde::Serialize;

use crate::{AppState, auth::extractor::AuthUser, error::AppError};

const STREAK_LOOKBACK: i64 = 366;

#[derive(Serialize, Debug, PartialEq)]
pub struct DayStats {
    date: NaiveDate,
    minutes_trained: i64,
    workouts: i64,
}

#[derive(Serialize)]
pub struct Summary {
    total_workouts: i64,
    total_minutes: i64,
    current_streak_days: i64,
}

#[derive(Serialize)]
pub struct WeeklyStats {
    days: Vec<DayStats>,
    summary: Summary,
}

/// Counts consecutive days with activity, ending today or (if none today) yesterday.
/// `dates_desc` must contain distinct dates, newest first.
pub fn compute_streak(dates_desc: &[NaiveDate], today: NaiveDate) -> i64 {
    let Some(yesterday) = today.pred_opt() else {
        return 0;
    };
    let mut expected = match dates_desc.first() {
        Some(first) if *first == today => today,
        Some(first) if *first == yesterday => yesterday,
        _ => return 0,
    };

    let mut streak = 0;
    for date in dates_desc {
        if *date != expected {
            break;
        }
        streak += 1;
        match expected.pred_opt() {
            Some(previous) => expected = previous,
            None => break,
        }
    }
    streak
}

/// Builds the 7 daily entries (oldest first, ending `today`), filling gaps with zeros.
pub fn fill_week(today: NaiveDate, rows: &[(NaiveDate, i64, i64)]) -> Vec<DayStats> {
    (0..7u64)
        .rev()
        .filter_map(|offset| today.checked_sub_days(Days::new(offset)))
        .map(|date| {
            let (minutes_trained, workouts) = rows
                .iter()
                .find(|(d, _, _)| *d == date)
                .map_or((0, 0), |(_, minutes, count)| (*minutes, *count));
            DayStats {
                date,
                minutes_trained,
                workouts,
            }
        })
        .collect()
}

pub async fn weekly(
    State(state): State<AppState>,
    AuthUser(user_id): AuthUser,
) -> Result<Json<WeeklyStats>, AppError> {
    let today = Utc::now().date_naive();
    let window_start = today
        .checked_sub_days(Days::new(6))
        .and_then(|d| d.and_hms_opt(0, 0, 0))
        .ok_or_else(|| AppError::Internal("date out of range".into()))?
        .and_utc();

    let rows = sqlx::query_as::<_, (NaiveDate, i64, i64)>(
        "SELECT (completed_at AT TIME ZONE 'UTC')::date AS day, \
                SUM(duration_minutes)::bigint, COUNT(*)::bigint \
         FROM workout_sessions WHERE user_id = $1 AND completed_at >= $2 GROUP BY day",
    )
    .bind(user_id)
    .bind(window_start)
    .fetch_all(&state.db)
    .await?;

    let streak_dates: Vec<NaiveDate> = sqlx::query_scalar(
        "SELECT DISTINCT (completed_at AT TIME ZONE 'UTC')::date AS day \
         FROM workout_sessions WHERE user_id = $1 ORDER BY day DESC LIMIT $2",
    )
    .bind(user_id)
    .bind(STREAK_LOOKBACK)
    .fetch_all(&state.db)
    .await?;

    let days = fill_week(today, &rows);
    let summary = Summary {
        total_workouts: days.iter().map(|d| d.workouts).sum(),
        total_minutes: days.iter().map(|d| d.minutes_trained).sum(),
        current_streak_days: compute_streak(&streak_dates, today),
    };
    Ok(Json(WeeklyStats { days, summary }))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn day(offset_back: u64) -> NaiveDate {
        NaiveDate::from_ymd_opt(2026, 12, 12)
            .unwrap()
            .checked_sub_days(Days::new(offset_back))
            .unwrap()
    }

    #[test]
    fn streak_is_zero_without_sessions() {
        assert_eq!(compute_streak(&[], day(0)), 0);
    }

    #[test]
    fn streak_counts_today_only() {
        assert_eq!(compute_streak(&[day(0)], day(0)), 1);
    }

    #[test]
    fn streak_survives_until_end_of_the_day_after_last_session() {
        assert_eq!(compute_streak(&[day(1), day(2)], day(0)), 2);
    }

    #[test]
    fn streak_is_zero_when_last_session_is_older_than_yesterday() {
        assert_eq!(compute_streak(&[day(2), day(3)], day(0)), 0);
    }

    #[test]
    fn streak_stops_at_the_first_gap() {
        assert_eq!(compute_streak(&[day(0), day(1), day(3)], day(0)), 2);
    }

    #[test]
    fn streak_counts_a_long_run() {
        let dates: Vec<NaiveDate> = (0..30).map(day).collect();
        assert_eq!(compute_streak(&dates, day(0)), 30);
    }

    #[test]
    fn week_is_seven_days_oldest_first_with_zero_fill() {
        let week = fill_week(day(0), &[(day(0), 50, 2)]);
        assert_eq!(week.len(), 7);
        assert_eq!(week[0].date, day(6));
        assert_eq!(week[0].minutes_trained, 0);
        assert_eq!(week[6].date, day(0));
        assert_eq!((week[6].minutes_trained, week[6].workouts), (50, 2));
    }
}
