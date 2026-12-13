# Kinevo Grid

A fitness app for iOS, Android and web: a **Rust** API with PostgreSQL and a **React Native (Expo)** client,
built with spec-driven development.

[![CI](https://github.com/Morraban-Grid/kinevo-grid/actions/workflows/ci.yml/badge.svg)](https://github.com/Morraban-Grid/kinevo-grid/actions/workflows/ci.yml)

<p align="center">
  <img src="docs/ui/login.png" width="170" alt="Login" />
  <img src="docs/ui/home.png" width="170" alt="Home" />
  <img src="docs/ui/workouts.png" width="170" alt="Workouts" />
  <img src="docs/ui/workout-detail.png" width="170" alt="Workout detail" />
  <img src="docs/ui/stats.png" width="170" alt="Statistics" />
</p>
<p align="center">
  <img src="docs/ui/nutrition.png" width="170" alt="Nutrition" />
  <img src="docs/ui/settings.png" width="170" alt="Settings" />
  <img src="docs/ui/login-error.png" width="170" alt="Login error message" />
</p>

**Assistant chat** (UI only, replies are pre-written examples):

<p align="center">
  <img src="docs/ui/chat-open.png" width="230" alt="Assistant chat: welcome message and suggestions" />
  <img src="docs/ui/chat.png" width="230" alt="Assistant chat: conversation with a demo reply" />
</p>

## Features

- Account creation and login with rotating refresh tokens and brute-force protection
- Workout catalog with exercises; log completed workouts
- Weekly activity chart and day streak
- Nutrition plans
- Assistant chat **UI** with suggestions (a demo: replies are pre-written; no real AI is connected yet)
- Typed API client generated from the OpenAPI contract

## Stack

| Layer | Technology |
|---|---|
| API | Rust, Axum, SQLx, Argon2id, JWT |
| Database | PostgreSQL 17 |
| Mobile | React Native + Expo (expo-router, TanStack Query, openapi-fetch), TypeScript |
| Tests | Rust integration tests on a real database, Jest, Playwright end-to-end |
| Runtime | Docker Compose |
| CI | GitHub Actions (backend, mobile, end-to-end) |

## Getting started

Requirements: Docker with Compose.

```bash
cp .env.example .env        # then set POSTGRES_PASSWORD and JWT_SECRET (openssl rand -hex 32)
docker compose up --build
```

- App (web preview): **http://localhost:8081**
- API: http://localhost:8080 (`/health/ready`)

To try it on a phone, install Expo Go, set `EXPO_PUBLIC_API_URL` to your computer's LAN address
(for example `http://192.168.1.20:8080`) and add the dev server origin to `CORS_ALLOWED_ORIGINS` if needed.

```bash
curl -X POST localhost:8080/auth/register \
  -H 'content-type: application/json' \
  -d '{"email":"demo@example.com","password":"correct-horse"}'
```

## API overview

The full contract is in [`specs/openapi.yaml`](specs/openapi.yaml).

| Endpoint | Auth | Purpose |
|---|---|---|
| `GET /health`, `GET /health/ready` | no | Liveness and readiness probes |
| `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout` | no | Sessions with rotating refresh tokens |
| `GET /me` | yes | Current user |
| `GET /workouts`, `GET /workouts/{id}` | yes | Workout catalog |
| `POST /sessions`, `GET /sessions` | yes | Log and list completed workouts |
| `GET /stats/weekly` | yes | Last 7 days and current streak |
| `GET /nutrition/plans` | yes | Nutrition plans |

## Spec-driven development

Every feature starts as a specification in [`specs/`](specs/) (requirements, plan, tasks and acceptance
criteria), and the tests map back to those acceptance criteria.

| Spec | Topic |
|---|---|
| [000](specs/000-foundation) | Monorepo, Docker, CI, health checks |
| [001](specs/001-authentication) | Registration, login, refresh rotation |
| [002](specs/002-fitness-domain) | Workouts, sessions, statistics, nutrition |
| [003](specs/003-mobile-app) | Mobile app |
| [004](specs/004-polish-and-hardening) | Rate limiting, e2e tests, packaging, docs |
| [005](specs/005-chat-ui) | Assistant chat UI (demo, no AI) |

## Documentation

- [Architecture](docs/architecture.md) — diagrams, data model and design decisions
- [Security notes](docs/security.md) — what is protected and the known limitations
- [Deployment](docs/deployment.md) — production compose file and hosting notes

## Repository layout

```
backend/   Rust API
mobile/    React Native (Expo) app
e2e/       Playwright end-to-end tests
specs/     Specifications and the OpenAPI contract
docs/      Documentation and screenshots
```

## Development

Backend (PostgreSQL is exposed on `localhost:5433`, configurable with `DB_PORT`):

```bash
docker compose up -d db
cd backend
export DATABASE_URL=postgres://kinevo:<POSTGRES_PASSWORD>@localhost:5433/kinevo
cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test
```

Integration tests use `#[sqlx::test]`, which creates an isolated database per test.

Mobile (Node 22):

```bash
cd mobile
npm ci
npm run gen:api      # regenerate src/api/schema.d.ts from specs/openapi.yaml
npm run typecheck && npm test
```

End-to-end (with the Compose stack running):

```bash
cd e2e
npm ci && npx playwright install chromium
npm test
```

## Roadmap

- Connect a real AI agent: implement the `ChatProvider` interface in `mobile/src/chat/provider.ts`
  (plus a backend endpoint) in place of the demo replies.
- Sign in with Google/Apple, password reset, email verification.

## Status

The backend and the web build are verified end to end. The app has not yet been exercised on a physical
device or emulator, and the project has not been deployed to a cloud provider.

## License

[MIT](LICENSE)
