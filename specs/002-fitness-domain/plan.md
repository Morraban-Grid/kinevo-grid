# 002 — Plan

## Data model
```
workouts(id, title, description, level CHECK in (...))
exercises(id, workout_id fk, name, duration_minutes > 0, position)
workout_sessions(id, user_id fk, workout_id fk, duration_minutes 1..600, completed_at)
nutrition_plans(id, name)
nutrition_items(id, plan_id fk, title, description, calories >= 0, goal CHECK in (...), position)
```
Catalog rows are seeded in migrations with fixed UUIDs so clients and tests can rely on them.
`workout_sessions` has an index on `(user_id, completed_at DESC)`.

## Design decisions
- Totals (`total_duration_minutes`, `total_calories`) are computed in SQL, never stored, so they cannot drift.
- Lists are loaded with two queries (parents, then children) and grouped in Rust; the catalogs are small.
- Weekly stats: one grouped SQL query for the 7-day window; missing days are filled with zeros in Rust. The streak is computed by a pure function over distinct session dates, which keeps it unit-testable.
- All days are UTC. Per-user time zones are a later improvement.
- Every handler takes the `AuthUser` extractor; session queries always filter by `user_id`.
- New `AppError::NotFound` renders `404 {"error": {"code": "not_found", ...}}`.

## Testing
Shared helpers live in `backend/tests/common`. Integration tests use `#[sqlx::test]`, so the seeded migrations are present in every test database.
