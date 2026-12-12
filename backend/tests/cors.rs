mod common;

use axum::{body::Body, http::Request};
use kinevo_api::cors::{cors_layer, parse_origins};
use sqlx::PgPool;
use tower::ServiceExt;

async fn preflight(app: axum::Router, origin: &str) -> axum::response::Response {
    app.oneshot(
        Request::builder()
            .method("OPTIONS")
            .uri("/auth/login")
            .header("origin", origin)
            .header("access-control-request-method", "POST")
            .header(
                "access-control-request-headers",
                "content-type,authorization",
            )
            .body(Body::empty())
            .unwrap(),
    )
    .await
    .unwrap()
}

// AC7
#[sqlx::test]
async fn preflight_is_allowed_only_for_configured_origins(pool: PgPool) {
    let origins = parse_origins("http://localhost:8081, https://app.example.com").unwrap();
    let app = common::app(pool).layer(cors_layer(origins));

    let allowed = preflight(app.clone(), "http://localhost:8081").await;
    assert_eq!(
        allowed
            .headers()
            .get("access-control-allow-origin")
            .unwrap(),
        "http://localhost:8081"
    );

    let denied = preflight(app, "https://evil.example.com").await;
    assert!(
        denied
            .headers()
            .get("access-control-allow-origin")
            .is_none()
    );
}

#[test]
fn invalid_origin_list_is_rejected() {
    assert!(parse_origins("http://ok.example.com,bad\norigin").is_err());
    assert!(parse_origins("").unwrap().is_empty());
}
