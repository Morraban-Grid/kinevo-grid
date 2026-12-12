use axum::{
    body::Body,
    http::{Request, StatusCode},
};
use http_body_util::BodyExt;
use kinevo_api::{AppState, auth::AuthSettings, build_router};
use sqlx::postgres::PgPoolOptions;
use tower::ServiceExt;

fn app() -> axum::Router {
    // Port 1 is never a PostgreSQL server, so the readiness probe must fail.
    let db = PgPoolOptions::new()
        .acquire_timeout(std::time::Duration::from_millis(300))
        .connect_lazy("postgres://u:p@127.0.0.1:1/none")
        .unwrap();
    build_router(AppState {
        db,
        auth: AuthSettings::new("test-secret-test-secret-test-secret".into()),
    })
}

#[tokio::test]
async fn liveness_returns_ok() {
    let res = app()
        .oneshot(Request::get("/health").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let body = res.into_body().collect().await.unwrap().to_bytes();
    assert_eq!(&body[..], br#"{"status":"ok"}"#);
}

#[tokio::test]
async fn readiness_fails_without_database() {
    let res = app()
        .oneshot(Request::get("/health/ready").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::SERVICE_UNAVAILABLE);
}
