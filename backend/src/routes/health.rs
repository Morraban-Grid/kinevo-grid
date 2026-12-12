use axum::{Json, extract::State, http::StatusCode};
use serde::Serialize;

use crate::AppState;

#[derive(Serialize)]
pub struct Health {
    pub status: &'static str,
}

/// Liveness probe: the process is up. Does not touch the database.
pub async fn liveness() -> Json<Health> {
    Json(Health { status: "ok" })
}

/// Readiness probe: the service can reach PostgreSQL.
pub async fn readiness(State(state): State<AppState>) -> (StatusCode, Json<Health>) {
    match sqlx::query("SELECT 1").execute(&state.db).await {
        Ok(_) => (StatusCode::OK, Json(Health { status: "ok" })),
        Err(err) => {
            tracing::error!(%err, "database readiness check failed");
            (
                StatusCode::SERVICE_UNAVAILABLE,
                Json(Health {
                    status: "unavailable",
                }),
            )
        }
    }
}
