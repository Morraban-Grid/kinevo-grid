# Security notes

This is a portfolio project, but it follows the practices expected from a real API. This page records
what is in place and, just as importantly, what is **not**.

## In place

| Area | Measure |
|---|---|
| Passwords | Argon2id (library defaults), hashed on a blocking thread; 8–128 characters |
| Login responses | Same `401` for unknown email and wrong password; a dummy hash is verified for unknown emails to keep timing similar |
| Brute force | After 5 failed logins per email in 15 minutes the API answers `429` with `Retry-After` |
| Access tokens | HS256 JWT, 15 minutes, secret from `JWT_SECRET` (at least 32 characters, validated at startup) |
| Refresh tokens | 32 random bytes, stored only as SHA-256, single use (rotation), reuse revokes all of the user's sessions |
| Authorization | Protected handlers take the `AuthUser` extractor; session and stats queries always filter by `user_id` |
| Errors | One error shape; internal details are logged server-side and never returned |
| SQL | Parameterized queries only |
| CORS | Allow-list from `CORS_ALLOWED_ORIGINS`; only the needed methods and headers |
| Containers | Multi-stage build, non-root runtime user, health checks; the production compose file does not publish the database |
| Secrets | Environment variables; `.env` is git-ignored; compose refuses to start without required secrets |
| Mobile storage | iOS Keychain / Android Keystore via SecureStore |

## Known limitations and trade-offs

- **Login limiter is keyed by email and kept in memory.** It avoids relying on client IPs (unreliable
  behind proxies and mobile networks), but a third party can temporarily lock a known email out, and
  counters reset on restart and are not shared between instances. Use a shared store (Redis) and
  add IP-based limits when running multiple instances.
- **Registration is not rate limited**, and there is no email verification or password reset yet.
- **Access tokens cannot be revoked before they expire** (up to 15 minutes). Logging out revokes the
  refresh token only.
- **Web builds keep tokens in `localStorage`**, which is readable by any script running on the page
  (XSS). Native builds use the secure keystore. A production web deployment should prefer
  `HttpOnly` cookies.
- **HS256 uses a shared secret.** Asymmetric signing (EdDSA/RS256) would let other services verify
  tokens without being able to mint them.
- **TLS is not terminated by the project.** Run it behind a reverse proxy or platform that provides HTTPS.
- **No audit logging or alerting** for suspicious activity.
- **Development database port** is published on `127.0.0.1` (default 5433) for running tests; the
  production compose file does not do this.
- **Dependency advisories:** `npm audit` reports moderate `minimatch` findings inside Expo's
  development tooling; they are not part of the runtime bundle.

## Reporting

Please open a GitHub issue or contact the repository owner for security concerns.
