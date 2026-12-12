# 001 — Plan

## Data model
```
users(id uuid pk, email text unique, password_hash text, created_at timestamptz)
refresh_tokens(id uuid pk, user_id fk -> users on delete cascade,
               token_hash text unique, expires_at, revoked_at null, created_at)
```
Migrations live in `backend/migrations` and run automatically at API startup.

## Design decisions
- Access token: HS256 JWT with `sub` (user id), `iat`, `exp`. Secret from `JWT_SECRET` (minimum 32 characters).
- Refresh token: 32 random bytes, hex encoded, returned once, stored as SHA-256. Rotation happens inside a transaction with `SELECT ... FOR UPDATE` to avoid races.
- Argon2id runs in `spawn_blocking` so it never stalls the async runtime.
- Login against an unknown email still verifies a dummy hash to keep response time similar.
- `AuthUser` is an Axum extractor; any handler that takes it becomes protected.
- All errors go through one `AppError` type that renders the JSON error shape.
- Runtime SQL queries (no compile-time macros) so the build needs no database.

## Testing
`#[sqlx::test]` gives every test its own fresh database with migrations applied. Tests need `DATABASE_URL` pointing at a PostgreSQL server (Docker Compose exposes it on localhost; CI uses a service container).
