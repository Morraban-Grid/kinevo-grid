use axum::{
    Json,
    extract::{Path, State},
};
use serde::Serialize;
use uuid::Uuid;

use crate::{AppState, auth::extractor::AuthUser, error::AppError};

#[derive(Serialize, sqlx::FromRow)]
pub struct Exercise {
    pub id: Uuid,
    pub name: String,
    pub duration_minutes: i32,
    #[serde(skip)]
    workout_id: Uuid,
}

#[derive(Serialize, sqlx::FromRow)]
struct WorkoutRow {
    id: Uuid,
    title: String,
    description: String,
    level: String,
    total_duration_minutes: i32,
}

#[derive(Serialize)]
pub struct Workout {
    #[serde(flatten)]
    row: WorkoutRow,
    exercises: Vec<Exercise>,
}

/// Loads workouts (all, or one when `only` is set) with their ordered exercises.
async fn fetch_workouts(state: &AppState, only: Option<Uuid>) -> Result<Vec<Workout>, AppError> {
    let rows = sqlx::query_as::<_, WorkoutRow>(
        "SELECT w.id, w.title, w.description, w.level, \
                COALESCE(SUM(e.duration_minutes), 0)::int AS total_duration_minutes \
         FROM workouts w LEFT JOIN exercises e ON e.workout_id = w.id \
         WHERE ($1::uuid IS NULL OR w.id = $1) \
         GROUP BY w.id ORDER BY w.title",
    )
    .bind(only)
    .fetch_all(&state.db)
    .await?;

    let exercises = sqlx::query_as::<_, Exercise>(
        "SELECT id, name, duration_minutes, workout_id FROM exercises \
         WHERE ($1::uuid IS NULL OR workout_id = $1) ORDER BY position",
    )
    .bind(only)
    .fetch_all(&state.db)
    .await?;

    Ok(rows
        .into_iter()
        .map(|row| {
            let own = exercises
                .iter()
                .filter(|e| e.workout_id == row.id)
                .map(|e| Exercise {
                    id: e.id,
                    name: e.name.clone(),
                    duration_minutes: e.duration_minutes,
                    workout_id: e.workout_id,
                })
                .collect();
            Workout {
                row,
                exercises: own,
            }
        })
        .collect())
}

pub async fn list(
    State(state): State<AppState>,
    _user: AuthUser,
) -> Result<Json<Vec<Workout>>, AppError> {
    Ok(Json(fetch_workouts(&state, None).await?))
}

pub async fn get(
    State(state): State<AppState>,
    _user: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<Json<Workout>, AppError> {
    fetch_workouts(&state, Some(id))
        .await?
        .pop()
        .map(Json)
        .ok_or(AppError::NotFound)
}
