use axum::{Json, extract::State};

use super::auth::User;
use crate::{AppState, auth::extractor::AuthUser, error::AppError};

/// Returns the profile of the authenticated user.
pub async fn get_me(
    State(state): State<AppState>,
    AuthUser(user_id): AuthUser,
) -> Result<Json<User>, AppError> {
    sqlx::query_as::<_, User>("SELECT id, email, created_at FROM users WHERE id = $1")
        .bind(user_id)
        .fetch_optional(&state.db)
        .await?
        .map(Json)
        .ok_or(AppError::Unauthorized)
}
