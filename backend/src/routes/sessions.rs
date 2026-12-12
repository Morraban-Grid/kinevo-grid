use axum::{
    Json,
    extract::{Query, State},
    http::StatusCode,
};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::{AppState, auth::extractor::AuthUser, error::AppError};

#[derive(Deserialize)]
pub struct NewSession {
    workout_id: Uuid,
    duration_minutes: Option<i32>,
}

#[derive(Serialize, sqlx::FromRow)]
pub struct Session {
    id: Uuid,
    workout_id: Uuid,
    workout_title: String,
    duration_minutes: i32,
    completed_at: DateTime<Utc>,
}

#[derive(Deserialize)]
pub struct ListParams {
    limit: Option<i64>,
}

pub async fn create(
    State(state): State<AppState>,
    AuthUser(user_id): AuthUser,
    Json(body): Json<NewSession>,
) -> Result<(StatusCode, Json<Session>), AppError> {
    if let Some(minutes) = body.duration_minutes
        && !(1..=600).contains(&minutes)
    {
        return Err(AppError::Validation(
            "duration_minutes must be between 1 and 600".into(),
        ));
    }

    let workout = sqlx::query_as::<_, (String, i32)>(
        "SELECT w.title, COALESCE(SUM(e.duration_minutes), 0)::int \
         FROM workouts w LEFT JOIN exercises e ON e.workout_id = w.id \
         WHERE w.id = $1 GROUP BY w.id",
    )
    .bind(body.workout_id)
    .fetch_optional(&state.db)
    .await?;
    let Some((workout_title, total_minutes)) = workout else {
        return Err(AppError::NotFound);
    };

    let duration = body.duration_minutes.unwrap_or(total_minutes).clamp(1, 600);
    let (id, completed_at) = sqlx::query_as::<_, (Uuid, DateTime<Utc>)>(
        "INSERT INTO workout_sessions (user_id, workout_id, duration_minutes) \
         VALUES ($1, $2, $3) RETURNING id, completed_at",
    )
    .bind(user_id)
    .bind(body.workout_id)
    .bind(duration)
    .fetch_one(&state.db)
    .await?;

    Ok((
        StatusCode::CREATED,
        Json(Session {
            id,
            workout_id: body.workout_id,
            workout_title,
            duration_minutes: duration,
            completed_at,
        }),
    ))
}

pub async fn list(
    State(state): State<AppState>,
    AuthUser(user_id): AuthUser,
    Query(params): Query<ListParams>,
) -> Result<Json<Vec<Session>>, AppError> {
    let limit = params.limit.unwrap_or(20);
    if !(1..=100).contains(&limit) {
        return Err(AppError::Validation(
            "limit must be between 1 and 100".into(),
        ));
    }

    let sessions = sqlx::query_as::<_, Session>(
        "SELECT s.id, s.workout_id, w.title AS workout_title, s.duration_minutes, s.completed_at \
         FROM workout_sessions s JOIN workouts w ON w.id = s.workout_id \
         WHERE s.user_id = $1 ORDER BY s.completed_at DESC LIMIT $2",
    )
    .bind(user_id)
    .bind(limit)
    .fetch_all(&state.db)
    .await?;
    Ok(Json(sessions))
}
