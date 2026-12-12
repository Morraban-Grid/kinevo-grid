#![allow(dead_code)]

use axum::{
    Router,
    body::Body,
    http::{Request, StatusCode},
};
use http_body_util::BodyExt;
use kinevo_api::{AppState, auth::AuthSettings, build_router};
use serde_json::{Value, json};
use sqlx::PgPool;
use tower::ServiceExt;

/// Seeded catalog ids (see `backend/migrations`).
pub const WORKOUT_MOBILITY: &str = "a0000000-0000-0000-0000-000000000001";

pub fn app(db: PgPool) -> Router {
    build_router(AppState {
        db,
        auth: AuthSettings::new("test-secret-test-secret-test-secret".into()),
    })
}

/// Sends a request and returns the status and the JSON body (`Null` when empty).
pub async fn send(
    app: &Router,
    method: &str,
    uri: &str,
    body: Option<Value>,
    bearer: Option<&str>,
) -> (StatusCode, Value) {
    let mut req = Request::builder().method(method).uri(uri);
    if let Some(token) = bearer {
        req = req.header("authorization", format!("Bearer {token}"));
    }
    let req = match body {
        Some(json) => req
            .header("content-type", "application/json")
            .body(Body::from(json.to_string())),
        None => req.body(Body::empty()),
    }
    .unwrap();

    let res = app.clone().oneshot(req).await.unwrap();
    let status = res.status();
    let bytes = res.into_body().collect().await.unwrap().to_bytes();
    let value = serde_json::from_slice(&bytes).unwrap_or(Value::Null);
    (status, value)
}

/// Registers a user and returns the full session response.
pub async fn register(app: &Router, email: &str) -> Value {
    let (status, body) = send(
        app,
        "POST",
        "/auth/register",
        Some(json!({ "email": email, "password": "correct-horse" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::CREATED);
    body
}

/// Registers a user and returns only its access token.
pub async fn register_token(app: &Router, email: &str) -> String {
    register(app, email).await["access_token"]
        .as_str()
        .unwrap()
        .to_string()
}
