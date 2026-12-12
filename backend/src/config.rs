use std::env;

use axum::http::HeaderValue;

use crate::cors::parse_origins;

/// Runtime configuration loaded from environment variables.
pub struct Config {
    pub database_url: String,
    pub jwt_secret: String,
    pub port: u16,
    pub cors_origins: Vec<HeaderValue>,
}

impl Config {
    /// Reads `DATABASE_URL` and `JWT_SECRET` (required), `PORT` (default 8080) and
    /// `CORS_ALLOWED_ORIGINS` (comma-separated, default `http://localhost:8081`).
    pub fn from_env() -> Result<Self, String> {
        let database_url =
            env::var("DATABASE_URL").map_err(|_| "DATABASE_URL must be set".to_string())?;
        let jwt_secret =
            env::var("JWT_SECRET").map_err(|_| "JWT_SECRET must be set".to_string())?;
        if jwt_secret.len() < 32 {
            return Err("JWT_SECRET must be at least 32 characters".into());
        }
        let port = match env::var("PORT") {
            Ok(value) => value
                .parse()
                .map_err(|_| format!("PORT must be a valid port number, got `{value}`"))?,
            Err(_) => 8080,
        };
        let cors_origins = parse_origins(
            &env::var("CORS_ALLOWED_ORIGINS").unwrap_or_else(|_| "http://localhost:8081".into()),
        )?;
        Ok(Self {
            database_url,
            jwt_secret,
            port,
            cors_origins,
        })
    }
}
