use axum::{Json, extract::State, http::StatusCode};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::{Postgres, Transaction};
use uuid::Uuid;

use crate::{
    AppState,
    auth::{
        password::{dummy_hash, hash_password, verify_password},
        tokens::{generate_refresh_token, hash_refresh_token, issue_access_token},
    },
    error::AppError,
};

#[derive(Deserialize)]
pub struct Credentials {
    email: String,
    password: String,
}

#[derive(Deserialize)]
pub struct RefreshRequest {
    refresh_token: String,
}

#[derive(Serialize, sqlx::FromRow)]
pub struct User {
    pub id: Uuid,
    pub email: String,
    pub created_at: DateTime<Utc>,
}

#[derive(Serialize)]
pub struct AuthResponse {
    user: User,
    access_token: String,
    refresh_token: String,
    token_type: &'static str,
    expires_in: i64,
}

fn normalize_email(raw: &str) -> Result<String, AppError> {
    let email = raw.trim().to_lowercase();
    let valid = email.len() <= 254
        && email.split_once('@').is_some_and(|(local, domain)| {
            !local.is_empty()
                && domain.contains('.')
                && !domain.starts_with('.')
                && !domain.ends_with('.')
                && !email.contains(char::is_whitespace)
        });
    if valid {
        Ok(email)
    } else {
        Err(AppError::Validation("Email is not valid".into()))
    }
}

fn validate_password(password: &str) -> Result<(), AppError> {
    let len = password.chars().count();
    if (8..=128).contains(&len) {
        Ok(())
    } else {
        Err(AppError::Validation(
            "Password must be between 8 and 128 characters".into(),
        ))
    }
}

/// Stores a new refresh token for the user and builds the session response.
async fn start_session(
    state: &AppState,
    tx: &mut Transaction<'_, Postgres>,
    user: User,
) -> Result<AuthResponse, AppError> {
    let refresh_token = generate_refresh_token();
    sqlx::query("INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)")
        .bind(user.id)
        .bind(hash_refresh_token(&refresh_token))
        .bind(Utc::now() + state.auth.refresh_ttl)
        .execute(&mut **tx)
        .await?;

    Ok(AuthResponse {
        access_token: issue_access_token(&state.auth, user.id)?,
        refresh_token,
        token_type: "Bearer",
        expires_in: state.auth.access_ttl.num_seconds(),
        user,
    })
}

pub async fn register(
    State(state): State<AppState>,
    Json(body): Json<Credentials>,
) -> Result<(StatusCode, Json<AuthResponse>), AppError> {
    let email = normalize_email(&body.email)?;
    validate_password(&body.password)?;
    let hash = hash_password(body.password).await?;

    let mut tx = state.db.begin().await?;
    let user = sqlx::query_as::<_, User>(
        "INSERT INTO users (email, password_hash) VALUES ($1, $2) \
         RETURNING id, email, created_at",
    )
    .bind(&email)
    .bind(hash)
    .fetch_one(&mut *tx)
    .await
    .map_err(|err| match err.as_database_error() {
        Some(db_err) if db_err.is_unique_violation() => AppError::EmailTaken,
        _ => err.into(),
    })?;

    let response = start_session(&state, &mut tx, user).await?;
    tx.commit().await?;
    Ok((StatusCode::CREATED, Json(response)))
}

pub async fn login(
    State(state): State<AppState>,
    Json(body): Json<Credentials>,
) -> Result<Json<AuthResponse>, AppError> {
    let email = normalize_email(&body.email)?;
    validate_password(&body.password)?;
    let limiter = &state.auth.login_limiter;
    limiter.check(&email).map_err(AppError::RateLimited)?;

    let row = sqlx::query_as::<_, (Uuid, String, DateTime<Utc>, String)>(
        "SELECT id, email, created_at, password_hash FROM users WHERE email = $1",
    )
    .bind(&email)
    .fetch_optional(&state.db)
    .await?;

    let Some((id, email, created_at, hash)) = row else {
        // Spend the same time as a real verification to avoid revealing which emails exist.
        verify_password(body.password, dummy_hash().to_string()).await?;
        limiter.record_failure(&email);
        return Err(AppError::InvalidCredentials);
    };
    if !verify_password(body.password, hash).await? {
        limiter.record_failure(&email);
        return Err(AppError::InvalidCredentials);
    }
    limiter.reset(&email);

    let user = User {
        id,
        email,
        created_at,
    };
    let mut tx = state.db.begin().await?;
    let response = start_session(&state, &mut tx, user).await?;
    tx.commit().await?;
    Ok(Json(response))
}

pub async fn refresh(
    State(state): State<AppState>,
    Json(body): Json<RefreshRequest>,
) -> Result<Json<AuthResponse>, AppError> {
    let token_hash = hash_refresh_token(&body.refresh_token);
    let mut tx = state.db.begin().await?;

    let row = sqlx::query_as::<_, (Uuid, Uuid, DateTime<Utc>, Option<DateTime<Utc>>)>(
        "SELECT id, user_id, expires_at, revoked_at FROM refresh_tokens \
         WHERE token_hash = $1 FOR UPDATE",
    )
    .bind(&token_hash)
    .fetch_optional(&mut *tx)
    .await?;
    let Some((token_id, user_id, expires_at, revoked_at)) = row else {
        return Err(AppError::Unauthorized);
    };

    if revoked_at.is_some() {
        // Reuse of a rotated token: assume theft and end every session of this user.
        sqlx::query(
            "UPDATE refresh_tokens SET revoked_at = now() \
             WHERE user_id = $1 AND revoked_at IS NULL",
        )
        .bind(user_id)
        .execute(&mut *tx)
        .await?;
        tx.commit().await?;
        return Err(AppError::Unauthorized);
    }
    if expires_at <= Utc::now() {
        return Err(AppError::Unauthorized);
    }

    sqlx::query("UPDATE refresh_tokens SET revoked_at = now() WHERE id = $1")
        .bind(token_id)
        .execute(&mut *tx)
        .await?;
    let user = sqlx::query_as::<_, User>("SELECT id, email, created_at FROM users WHERE id = $1")
        .bind(user_id)
        .fetch_one(&mut *tx)
        .await?;

    let response = start_session(&state, &mut tx, user).await?;
    tx.commit().await?;
    Ok(Json(response))
}

pub async fn logout(
    State(state): State<AppState>,
    Json(body): Json<RefreshRequest>,
) -> Result<StatusCode, AppError> {
    sqlx::query(
        "UPDATE refresh_tokens SET revoked_at = now() \
         WHERE token_hash = $1 AND revoked_at IS NULL",
    )
    .bind(hash_refresh_token(&body.refresh_token))
    .execute(&state.db)
    .await?;
    Ok(StatusCode::NO_CONTENT)
}
