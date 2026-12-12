//! Kinevo API library: router construction and shared application state.

pub mod auth;
pub mod config;
pub mod cors;
pub mod error;
pub mod routes;

use axum::{
    Router,
    routing::{get, post},
};
use sqlx::PgPool;
use tower_http::trace::TraceLayer;

use auth::AuthSettings;

/// Shared state injected into every handler.
#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
    pub auth: AuthSettings,
}

/// Builds the application router.
pub fn build_router(state: AppState) -> Router {
    Router::new()
        .route("/health", get(routes::health::liveness))
        .route("/health/ready", get(routes::health::readiness))
        .route("/auth/register", post(routes::auth::register))
        .route("/auth/login", post(routes::auth::login))
        .route("/auth/refresh", post(routes::auth::refresh))
        .route("/auth/logout", post(routes::auth::logout))
        .route("/me", get(routes::me::get_me))
        .route("/workouts", get(routes::workouts::list))
        .route("/workouts/{id}", get(routes::workouts::get))
        .route(
            "/sessions",
            post(routes::sessions::create).get(routes::sessions::list),
        )
        .route("/stats/weekly", get(routes::stats::weekly))
        .route("/nutrition/plans", get(routes::nutrition::list_plans))
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}
