# Kinevo Grid

A fitness app with a Rust backend and a React Native (Expo) mobile client for iOS and Android.

> Status: early development. The project follows spec-driven development; see [`specs/`](specs/).

## Stack

| Layer | Technology |
|---|---|
| API | Rust, Axum, SQLx |
| Database | PostgreSQL 17 |
| Mobile | React Native + Expo (planned) |
| Runtime | Docker Compose |
| CI | GitHub Actions |

## Getting started

Requirements: Docker with Compose.

```bash
cp .env.example .env        # then set POSTGRES_PASSWORD and JWT_SECRET (openssl rand -hex 32)
docker compose up --build
curl localhost:8080/health/ready
```

Try the authentication flow:

```bash
curl -X POST localhost:8080/auth/register \
  -H 'content-type: application/json' \
  -d '{"email":"demo@example.com","password":"correct-horse"}'
```

The full contract is in [`specs/openapi.yaml`](specs/openapi.yaml).

## API overview

| Endpoint | Auth | Purpose |
|---|---|---|
| `GET /health`, `GET /health/ready` | no | Liveness and readiness probes |
| `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout` | no | Sessions with rotating refresh tokens |
| `GET /me` | yes | Current user |
| `GET /workouts`, `GET /workouts/{id}` | yes | Workout catalog |
| `POST /sessions`, `GET /sessions` | yes | Log and list completed workouts |
| `GET /stats/weekly` | yes | Last 7 days and current streak |
| `GET /nutrition/plans` | yes | Nutrition plans |

## Repository layout

```
backend/   Rust API
mobile/    React Native app (planned)
specs/     Specifications and the OpenAPI contract
docs/      Additional documentation
```

## Development

```bash
docker compose up -d db     # PostgreSQL is exposed on localhost:5433 (DB_PORT)
cd backend
export DATABASE_URL=postgres://kinevo:<POSTGRES_PASSWORD>@localhost:5433/kinevo
cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test
```

Integration tests use `#[sqlx::test]`, which creates an isolated database per test.
