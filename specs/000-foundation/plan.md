# 000 — Plan

- Monorepo: `backend/` (Rust), `mobile/` (React Native + Expo, added later), `specs/`, `docs/`.
- Backend: Axum 0.8, Tokio, SQLx (PostgreSQL), tracing. Library crate (`lib.rs`) exposes `build_router` so tests can call the router without a network.
- Database connection is lazy so the API boots independently of PostgreSQL; readiness reports the real state.
- Docker: multi-stage build with dependency caching, non-root runtime user, container healthcheck. Compose waits for the DB healthcheck.
- Secrets: `.env` (git-ignored) with `.env.example` as template; compose refuses to start without `POSTGRES_PASSWORD`.
