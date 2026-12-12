mod common;

use axum::http::StatusCode;
use common::{app, register, send};
use serde_json::json;
use sqlx::PgPool;

// AC1
#[sqlx::test]
async fn register_then_get_me(pool: PgPool) {
    let app = app(pool);
    let session = register(&app, "Ana@Example.com ").await;
    assert_eq!(session["token_type"], "Bearer");

    let token = session["access_token"].as_str().unwrap();
    let (status, me) = send(&app, "GET", "/me", None, Some(token)).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(me["email"], "ana@example.com");
}

// AC2
#[sqlx::test]
async fn duplicate_email_is_rejected_case_insensitively(pool: PgPool) {
    let app = app(pool);
    register(&app, "ana@example.com").await;
    let (status, body) = send(
        &app,
        "POST",
        "/auth/register",
        Some(json!({ "email": "ANA@example.com", "password": "another-pass" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::CONFLICT);
    assert_eq!(body["error"]["code"], "email_taken");
}

// R3, R11
#[sqlx::test]
async fn invalid_input_returns_422(pool: PgPool) {
    let app = app(pool);
    for payload in [
        json!({ "email": "not-an-email", "password": "correct-horse" }),
        json!({ "email": "ana@example.com", "password": "short" }),
    ] {
        let (status, body) = send(&app, "POST", "/auth/register", Some(payload), None).await;
        assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY);
        assert_eq!(body["error"]["code"], "validation_error");
    }
}

#[sqlx::test]
async fn login_succeeds_with_correct_password(pool: PgPool) {
    let app = app(pool);
    register(&app, "ana@example.com").await;
    let (status, body) = send(
        &app,
        "POST",
        "/auth/login",
        Some(json!({ "email": "ana@example.com", "password": "correct-horse" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert!(body["access_token"].is_string());
}

// AC3
#[sqlx::test]
async fn wrong_password_and_unknown_email_look_identical(pool: PgPool) {
    let app = app(pool);
    register(&app, "ana@example.com").await;

    let (s1, b1) = send(
        &app,
        "POST",
        "/auth/login",
        Some(json!({ "email": "ana@example.com", "password": "wrong-password" })),
        None,
    )
    .await;
    let (s2, b2) = send(
        &app,
        "POST",
        "/auth/login",
        Some(json!({ "email": "nobody@example.com", "password": "wrong-password" })),
        None,
    )
    .await;
    assert_eq!(s1, StatusCode::UNAUTHORIZED);
    assert_eq!(s1, s2);
    assert_eq!(b1, b2);
}

// AC4
#[sqlx::test]
async fn refresh_rotates_and_detects_reuse(pool: PgPool) {
    let app = app(pool);
    let first = register(&app, "ana@example.com").await;
    let old = first["refresh_token"].as_str().unwrap();

    let (status, second) = send(
        &app,
        "POST",
        "/auth/refresh",
        Some(json!({ "refresh_token": old })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let new = second["refresh_token"].as_str().unwrap();
    assert_ne!(old, new);

    // Reusing the old token fails and revokes the newer one as well.
    let (status, _) = send(
        &app,
        "POST",
        "/auth/refresh",
        Some(json!({ "refresh_token": old })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    let (status, _) = send(
        &app,
        "POST",
        "/auth/refresh",
        Some(json!({ "refresh_token": new })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
}

// AC5
#[sqlx::test]
async fn logout_revokes_refresh_token(pool: PgPool) {
    let app = app(pool);
    let session = register(&app, "ana@example.com").await;
    let token = session["refresh_token"].as_str().unwrap();

    let (status, _) = send(
        &app,
        "POST",
        "/auth/logout",
        Some(json!({ "refresh_token": token })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::NO_CONTENT);

    let (status, _) = send(
        &app,
        "POST",
        "/auth/refresh",
        Some(json!({ "refresh_token": token })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
}

// AC6
#[sqlx::test]
async fn me_requires_a_valid_token(pool: PgPool) {
    let app = app(pool);
    let (status, body) = send(&app, "GET", "/me", None, None).await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
    assert_eq!(body["error"]["code"], "unauthorized");

    let (status, _) = send(&app, "GET", "/me", None, Some("garbage")).await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
}
