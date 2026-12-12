# 004 — Polish and hardening

## Goal
Make the project presentable and safer: brute-force protection on login, an end-to-end test suite in CI, production-ready packaging and clear documentation.

## Requirements
- R1: After 5 failed logins for the same email within 15 minutes, further `POST /auth/login` calls for that email return `429` with code `rate_limited` and a `Retry-After` header (seconds), even with the correct password, until the window expires.
- R2: A successful login resets that email's failure counter. Other emails are unaffected.
- R3: The tab bar shows an icon next to every label.
- R4: An end-to-end browser suite (Playwright) lives in `e2e/` and covers registration, session persistence, completing a workout, token refresh, logout and a failed login. It runs against the Docker Compose stack in CI.
- R5: `docker-compose.prod.yml` runs the API and PostgreSQL without publishing the database port and without the dev server; it validates with `docker compose config`.
- R6: Documentation in English: `docs/architecture.md` (Mermaid diagram, data flow, decisions), `docs/security.md` (threat notes and known trade-offs), `docs/deployment.md`.
- R7: The README shows screenshots of the app.

## Acceptance criteria
- AC1: Integration test: 5 wrong passwords → the 6th attempt (correct password) returns `429` with `Retry-After`.
- AC2: Integration test: a success after 4 failures resets the counter; another email is not blocked.
- AC3: Unit tests cover the limiter window expiry and the reset.
- AC4: The OpenAPI contract documents `429` and the generated mobile types are in sync.
- AC5: The e2e suite passes locally and in CI.
- AC6: `docker compose -f docker-compose.prod.yml config` succeeds.

## Known trade-offs
- The limiter is keyed by email, not IP (IPs are unreliable behind proxies and mobile networks). An attacker can therefore temporarily lock a known email out. It is in-memory, so it resets on restart and is per instance. A shared store (Redis) is the next step if the API is scaled horizontally.
- Registration is not rate limited yet.

## Out of scope
Actual cloud deployment, a custom domain, TLS termination, CAPTCHA, a license choice (left to the repository owner).
