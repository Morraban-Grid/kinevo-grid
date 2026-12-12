# Architecture

## Overview

```mermaid
flowchart LR
    subgraph Client["Mobile app (Expo / React Native)"]
        UI["Screens (expo-router)"]
        RQ["TanStack Query"]
        SM["Session manager<br/>(token refresh, single-flight)"]
        TS["Token storage<br/>SecureStore / localStorage"]
        UI --> RQ --> SM
        SM <--> TS
    end

    subgraph Server["Docker Compose"]
        API["Rust API<br/>Axum + SQLx"]
        DB[("PostgreSQL 17")]
        API --> DB
    end

    SM -- "HTTPS / JSON<br/>Bearer access token" --> API
    SPEC["specs/openapi.yaml"] -. "generates types" .-> Client
    SPEC -. "contract the API implements" .-> API
```

The OpenAPI document is the single source of truth: the Rust handlers implement it, and the
mobile client's TypeScript types are **generated** from it (CI fails if they drift).

## Repository layout

| Path | Purpose |
|---|---|
| `specs/` | Spec-driven development: one folder per feature (`spec.md`, `plan.md`, `tasks.md`) plus `openapi.yaml` |
| `backend/` | Rust API: `routes/` (HTTP), `auth/` (passwords, tokens, limiter), `error.rs`, `migrations/` |
| `mobile/` | Expo app: `src/app` (routes), `src/api` (client, session, hooks), `src/components` |
| `e2e/` | Playwright browser tests against the Compose stack |
| `docs/` | This documentation and screenshots |

## Authentication flow

```mermaid
sequenceDiagram
    participant App
    participant API
    participant DB

    App->>API: POST /auth/login (email, password)
    API->>DB: load user, verify Argon2id hash
    API->>DB: store SHA-256(refresh token)
    API-->>App: access token (JWT, 15 min) + refresh token (30 days)

    App->>API: GET /stats/weekly (Bearer access token)
    API-->>App: 401 (access token expired)
    App->>API: POST /auth/refresh (refresh token)
    API->>DB: revoke old token, insert new one (one transaction)
    API-->>App: new access + refresh tokens
    App->>API: retry GET /stats/weekly
    API-->>App: 200
```

If a refresh token that was already rotated is presented again, the API assumes theft and
revokes every active refresh token of that user.

## Data model

```mermaid
erDiagram
    users ||--o{ refresh_tokens : has
    users ||--o{ workout_sessions : logs
    workouts ||--o{ exercises : contains
    workouts ||--o{ workout_sessions : "is performed in"
    nutrition_plans ||--o{ nutrition_items : contains
```

Catalog tables (`workouts`, `exercises`, `nutrition_*`) are seeded by migrations; user data lives in
`users`, `refresh_tokens` and `workout_sessions`. Totals such as workout duration and plan calories are
computed in SQL rather than stored.

## Key decisions

| Decision | Why |
|---|---|
| Spec-driven, contract-first | Behaviour is agreed (and testable) before code; clients cannot drift from the API |
| Axum + SQLx with runtime queries | Small, explicit stack; no database needed at build time |
| Opaque, hashed, rotating refresh tokens | Revocable sessions and reuse detection, unlike long-lived JWTs |
| Short-lived JWT access tokens | Stateless verification on every request |
| Library crate + `build_router` | Integration tests drive the router in-process, no sockets |
| `#[sqlx::test]` | Every test gets its own migrated database, so tests are isolated and parallel |
| Expo + expo-router | One codebase for iOS, Android and web; file-based routing |
| TanStack Query | Caching, loading/error states and invalidation without hand-written plumbing |
| Bars built from `View`s | No chart dependency; identical rendering on every platform |
| All days in UTC | Simple and consistent; per-user time zones are a documented future step |
