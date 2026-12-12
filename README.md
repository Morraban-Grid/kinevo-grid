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
cp .env.example .env        # then set POSTGRES_PASSWORD
docker compose up --build
curl localhost:8080/health/ready
```

## Repository layout

```
backend/   Rust API
mobile/    React Native app (planned)
specs/     Specifications and the OpenAPI contract
docs/      Additional documentation
```

## Development

```bash
cd backend
cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test
```
