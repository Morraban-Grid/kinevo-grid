use chrono::Utc;
use jsonwebtoken::{DecodingKey, EncodingKey, Header, Validation, decode, encode};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use uuid::Uuid;

use super::AuthSettings;
use crate::error::AppError;

#[derive(Serialize, Deserialize)]
struct Claims {
    sub: Uuid,
    iat: i64,
    exp: i64,
}

/// Issues a signed access token (JWT, HS256) for the given user.
pub fn issue_access_token(settings: &AuthSettings, user_id: Uuid) -> Result<String, AppError> {
    let now = Utc::now();
    let claims = Claims {
        sub: user_id,
        iat: now.timestamp(),
        exp: (now + settings.access_ttl).timestamp(),
    };
    let key = EncodingKey::from_secret(settings.jwt_secret.as_bytes())
        .map_err(|e| AppError::Internal(format!("invalid jwt secret: {e}")))?;
    encode(&Header::default(), &claims, &key)
        .map_err(|e| AppError::Internal(format!("jwt encoding failed: {e}")))
}

/// Verifies an access token and returns the user id it was issued for.
pub fn verify_access_token(settings: &AuthSettings, token: &str) -> Result<Uuid, AppError> {
    let key = DecodingKey::from_secret(settings.jwt_secret.as_bytes())
        .map_err(|e| AppError::Internal(format!("invalid jwt secret: {e}")))?;
    decode::<Claims>(token, &key, &Validation::default())
        .map(|data| data.claims.sub)
        .map_err(|_| AppError::Unauthorized)
}

/// Generates an opaque refresh token: 32 random bytes, hex encoded.
pub fn generate_refresh_token() -> String {
    let mut bytes = [0u8; 32];
    rand::fill(&mut bytes);
    hex::encode(bytes)
}

/// Refresh tokens are stored hashed so a database leak does not expose them.
pub fn hash_refresh_token(token: &str) -> String {
    hex::encode(Sha256::digest(token.as_bytes()))
}
