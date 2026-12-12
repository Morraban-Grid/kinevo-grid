# 004 — Plan

## Login rate limiting
- `auth::limiter::LoginLimiter`: `Arc<Mutex<HashMap<String, Entry>>>`, `Entry { failures, window_start }`. Fixed window per email. Time is passed in (`*_at(now)`) so tests do not sleep. Expired entries are pruned when the map grows past 10 000 keys.
- Lives in `AuthSettings`, so `AppState` and all existing tests are unchanged.
- `login` order: normalize → `check` → verify → on failure `record_failure`, on success `reset`.
- New `AppError::RateLimited(retry_after_secs)` → `429`, `{"error": {"code": "rate_limited"}}` plus `Retry-After`.

## Mobile
Tab icons from `@expo/vector-icons` (Ionicons), installed with `expo install` for SDK compatibility. A `429` simply surfaces the server message on the login form.

## End-to-end tests
`e2e/` is a standalone Node package using `@playwright/test`. It targets `E2E_BASE_URL` (default `http://localhost:8081`). In CI a job writes a `.env`, runs `docker compose up -d --build`, waits for the API and the web bundle, then runs the suite and uploads screenshots as an artifact.

## Packaging and docs
- `docker-compose.prod.yml`: restart policies, no DB port, no bind mounts, required secrets.
- Mermaid diagrams render natively on GitHub.
- Screenshots are produced by the e2e suite and committed under `docs/screenshots/`.
