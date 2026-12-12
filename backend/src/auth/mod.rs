pub mod extractor;
pub mod limiter;
pub mod password;
pub mod tokens;

use chrono::Duration;

use limiter::LoginLimiter;

/// Token and login-protection configuration shared through the application state.
#[derive(Clone)]
pub struct AuthSettings {
    pub jwt_secret: String,
    pub access_ttl: Duration,
    pub refresh_ttl: Duration,
    /// Blocks an email after repeated failed logins.
    pub login_limiter: LoginLimiter,
}

impl AuthSettings {
    pub fn new(jwt_secret: String) -> Self {
        Self {
            jwt_secret,
            access_ttl: Duration::minutes(15),
            refresh_ttl: Duration::days(30),
            // 5 failed attempts per 15 minutes.
            login_limiter: LoginLimiter::new(5, std::time::Duration::from_secs(15 * 60)),
        }
    }
}
