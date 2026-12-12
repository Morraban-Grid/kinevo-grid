mod common;

use axum::http::StatusCode;
use common::{app, register, send};
use serde_json::{Value, json};
use sqlx::PgPool;

async fn login(app: &axum::Router, email: &str, password: &str) -> StatusCode {
    let (status, _) = send(
        app,
        "POST",
        "/auth/login",
        Some(json!({ "email": email, "password": password })),
        None,
    )
    .await;
    status
}

// AC1
#[sqlx::test]
async fn blocks_login_after_five_failures_even_with_the_right_password(pool: PgPool) {
    let app = app(pool);
    register(&app, "ana@example.com").await;

    for _ in 0..5 {
        assert_eq!(
            login(&app, "ana@example.com", "wrong-password").await,
            StatusCode::UNAUTHORIZED
        );
    }

    let (status, body): (StatusCode, Value) = send(
        &app,
        "POST",
        "/auth/login",
        Some(json!({ "email": "ana@example.com", "password": "correct-horse" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::TOO_MANY_REQUESTS);
    assert_eq!(body["error"]["code"], "rate_limited");
}

#[sqlx::test]
async fn blocked_response_carries_retry_after(pool: PgPool) {
    use axum::{body::Body, http::Request};
    use tower::ServiceExt;

    let app = app(pool);
    for _ in 0..5 {
        login(&app, "ghost@example.com", "wrong-password").await;
    }
    let res = app
        .oneshot(
            Request::post("/auth/login")
                .header("content-type", "application/json")
                .body(Body::from(
                    json!({ "email": "ghost@example.com", "password": "wrong-password" })
                        .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::TOO_MANY_REQUESTS);
    let seconds: u64 = res
        .headers()
        .get("retry-after")
        .unwrap()
        .to_str()
        .unwrap()
        .parse()
        .unwrap();
    assert!((1..=900).contains(&seconds));
}

// AC2
#[sqlx::test]
async fn success_resets_the_counter_and_other_emails_are_unaffected(pool: PgPool) {
    let app = app(pool);
    register(&app, "ana@example.com").await;
    register(&app, "bob@example.com").await;

    for _ in 0..4 {
        login(&app, "ana@example.com", "wrong-password").await;
    }
    assert_eq!(
        login(&app, "ana@example.com", "correct-horse").await,
        StatusCode::OK
    );
    // The counter restarted: four more failures still do not block.
    for _ in 0..4 {
        login(&app, "ana@example.com", "wrong-password").await;
    }
    assert_eq!(
        login(&app, "ana@example.com", "correct-horse").await,
        StatusCode::OK
    );

    for _ in 0..5 {
        login(&app, "ana@example.com", "wrong-password").await;
    }
    assert_eq!(
        login(&app, "bob@example.com", "correct-horse").await,
        StatusCode::OK
    );
}
