mod common;

use axum::http::StatusCode;
use common::{WORKOUT_MOBILITY, app, register_token, send};
use serde_json::json;
use sqlx::PgPool;

// AC6
#[sqlx::test]
async fn domain_endpoints_require_authentication(pool: PgPool) {
    let app = app(pool);
    for (method, uri) in [
        ("GET", "/workouts"),
        (
            "GET",
            format!("/workouts/{WORKOUT_MOBILITY}").leak() as &str,
        ),
        ("GET", "/sessions"),
        ("POST", "/sessions"),
        ("GET", "/stats/weekly"),
        ("GET", "/nutrition/plans"),
    ] {
        let (status, _) = send(&app, method, uri, None, None).await;
        assert_eq!(status, StatusCode::UNAUTHORIZED, "{method} {uri}");
    }
}

// AC1
#[sqlx::test]
async fn catalog_is_seeded(pool: PgPool) {
    let app = app(pool);
    let token = register_token(&app, "ana@example.com").await;

    let (status, workouts) = send(&app, "GET", "/workouts", None, Some(&token)).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(workouts.as_array().unwrap().len(), 3);

    let (status, plans) = send(&app, "GET", "/nutrition/plans", None, Some(&token)).await;
    assert_eq!(status, StatusCode::OK);
    let plans = plans.as_array().unwrap();
    assert_eq!(plans.len(), 2);
    let balanced = plans.iter().find(|p| p["name"] == "Balanced Day").unwrap();
    assert_eq!(balanced["total_calories"], 1210);
    assert_eq!(balanced["items"].as_array().unwrap().len(), 3);
}

#[sqlx::test]
async fn workout_detail_has_ordered_exercises_and_total(pool: PgPool) {
    let app = app(pool);
    let token = register_token(&app, "ana@example.com").await;

    let (status, workout) = send(
        &app,
        "GET",
        &format!("/workouts/{WORKOUT_MOBILITY}"),
        None,
        Some(&token),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(workout["title"], "Morning Mobility Flow");
    assert_eq!(workout["level"], "beginner");
    assert_eq!(workout["total_duration_minutes"], 20);
    assert_eq!(workout["exercises"][0]["name"], "Neck Rolls");
    assert_eq!(workout["exercises"].as_array().unwrap().len(), 4);

    let (status, body) = send(
        &app,
        "GET",
        "/workouts/00000000-0000-0000-0000-000000000000",
        None,
        Some(&token),
    )
    .await;
    assert_eq!(status, StatusCode::NOT_FOUND);
    assert_eq!(body["error"]["code"], "not_found");
}

// AC2
#[sqlx::test]
async fn session_defaults_to_workout_duration(pool: PgPool) {
    let app = app(pool);
    let token = register_token(&app, "ana@example.com").await;

    let (status, session) = send(
        &app,
        "POST",
        "/sessions",
        Some(json!({ "workout_id": WORKOUT_MOBILITY })),
        Some(&token),
    )
    .await;
    assert_eq!(status, StatusCode::CREATED);
    assert_eq!(session["duration_minutes"], 20);
    assert_eq!(session["workout_title"], "Morning Mobility Flow");
}

#[sqlx::test]
async fn session_validation(pool: PgPool) {
    let app = app(pool);
    let token = register_token(&app, "ana@example.com").await;

    for minutes in [0, 601, -5] {
        let (status, _) = send(
            &app,
            "POST",
            "/sessions",
            Some(json!({ "workout_id": WORKOUT_MOBILITY, "duration_minutes": minutes })),
            Some(&token),
        )
        .await;
        assert_eq!(
            status,
            StatusCode::UNPROCESSABLE_ENTITY,
            "minutes={minutes}"
        );
    }

    let (status, _) = send(
        &app,
        "POST",
        "/sessions",
        Some(json!({ "workout_id": "00000000-0000-0000-0000-000000000000" })),
        Some(&token),
    )
    .await;
    assert_eq!(status, StatusCode::NOT_FOUND);

    for limit in [0, 101] {
        let (status, _) = send(
            &app,
            "GET",
            &format!("/sessions?limit={limit}"),
            None,
            Some(&token),
        )
        .await;
        assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY, "limit={limit}");
    }
}

// AC3
#[sqlx::test]
async fn users_only_see_their_own_data(pool: PgPool) {
    let app = app(pool);
    let ana = register_token(&app, "ana@example.com").await;
    let bob = register_token(&app, "bob@example.com").await;

    let (status, _) = send(
        &app,
        "POST",
        "/sessions",
        Some(json!({ "workout_id": WORKOUT_MOBILITY, "duration_minutes": 25 })),
        Some(&ana),
    )
    .await;
    assert_eq!(status, StatusCode::CREATED);

    let (_, ana_sessions) = send(&app, "GET", "/sessions", None, Some(&ana)).await;
    let (_, bob_sessions) = send(&app, "GET", "/sessions", None, Some(&bob)).await;
    assert_eq!(ana_sessions.as_array().unwrap().len(), 1);
    assert_eq!(bob_sessions.as_array().unwrap().len(), 0);

    let (_, bob_stats) = send(&app, "GET", "/stats/weekly", None, Some(&bob)).await;
    assert_eq!(bob_stats["summary"]["total_workouts"], 0);
    assert_eq!(bob_stats["summary"]["current_streak_days"], 0);
}

// AC4
#[sqlx::test]
async fn weekly_stats_reflect_logged_sessions(pool: PgPool) {
    let app = app(pool);
    let token = register_token(&app, "ana@example.com").await;

    for minutes in [30, 20] {
        let (status, _) = send(
            &app,
            "POST",
            "/sessions",
            Some(json!({ "workout_id": WORKOUT_MOBILITY, "duration_minutes": minutes })),
            Some(&token),
        )
        .await;
        assert_eq!(status, StatusCode::CREATED);
    }

    let (status, stats) = send(&app, "GET", "/stats/weekly", None, Some(&token)).await;
    assert_eq!(status, StatusCode::OK);
    let days = stats["days"].as_array().unwrap();
    assert_eq!(days.len(), 7);
    assert_eq!(days[6]["minutes_trained"], 50);
    assert_eq!(days[6]["workouts"], 2);
    assert_eq!(days[0]["minutes_trained"], 0);
    assert_eq!(stats["summary"]["total_minutes"], 50);
    assert_eq!(stats["summary"]["total_workouts"], 2);
    assert_eq!(stats["summary"]["current_streak_days"], 1);
}

#[sqlx::test]
async fn sessions_are_listed_newest_first_with_limit(pool: PgPool) {
    let app = app(pool);
    let token = register_token(&app, "ana@example.com").await;
    for minutes in [10, 20, 30] {
        send(
            &app,
            "POST",
            "/sessions",
            Some(json!({ "workout_id": WORKOUT_MOBILITY, "duration_minutes": minutes })),
            Some(&token),
        )
        .await;
    }

    let (_, sessions) = send(&app, "GET", "/sessions?limit=2", None, Some(&token)).await;
    let sessions = sessions.as_array().unwrap();
    assert_eq!(sessions.len(), 2);
    assert_eq!(sessions[0]["duration_minutes"], 30);
    assert_eq!(sessions[1]["duration_minutes"], 20);
}
