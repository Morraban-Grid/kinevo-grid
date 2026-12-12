# 000 — Foundation

## Goal
A reproducible monorepo where the Rust API and PostgreSQL run with a single command, with CI enforcing quality.

## Requirements
- R1: `docker compose up --build` starts PostgreSQL and the API.
- R2: `GET /health` returns `200 {"status":"ok"}` without touching the database.
- R3: `GET /health/ready` returns `200` when PostgreSQL is reachable, otherwise `503 {"status":"unavailable"}`.
- R4: Configuration comes from environment variables; no secrets are committed.
- R5: CI runs `cargo fmt --check`, `cargo clippy -D warnings` and `cargo test`.

## Acceptance criteria
- AC1: After `docker compose up`, `curl localhost:8080/health/ready` returns 200.
- AC2: Stopping the `db` container makes `/health/ready` return 503 while `/health` stays 200.
- AC3: CI is green on `main`.
