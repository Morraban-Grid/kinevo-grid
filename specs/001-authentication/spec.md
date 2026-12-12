# 001 — Authentication

## Goal
Users can create an account, log in from the mobile app and call protected endpoints securely.

## User stories
- As a new user I can register with an email and a password.
- As a returning user I can log in and stay logged in without retyping my password.
- As a user I can log out, which invalidates my session on the server.
- As a logged-in user I can fetch my own profile.

## Requirements
- R1: `POST /auth/register` creates a user and returns a session (`201`).
- R2: Emails are trimmed and lower-cased; they are unique (`409` if taken).
- R3: Passwords must be 8–128 characters and are stored only as Argon2id hashes.
- R4: `POST /auth/login` returns a session, or `401` with a generic message (never reveal whether the email exists).
- R5: A session is a short-lived JWT access token (15 minutes) plus an opaque refresh token (30 days).
- R6: Refresh tokens are stored only as SHA-256 hashes and rotated on every use via `POST /auth/refresh`.
- R7: Presenting an already-used refresh token revokes every active refresh token of that user (reuse detection).
- R8: `POST /auth/logout` revokes the given refresh token and always returns `204`.
- R9: `GET /me` requires `Authorization: Bearer <access token>` and returns the profile.
- R10: Errors use the shape `{"error": {"code": "...", "message": "..."}}`.
- R11: Invalid input returns `422`.

## Acceptance criteria
- AC1: Register, then `GET /me` with the returned access token returns the same email.
- AC2: Registering the same email twice (any letter case) returns `409`.
- AC3: Login with a wrong password and login with an unknown email return the same `401`.
- AC4: A refresh token works once; reusing it returns `401` and revokes the newer token too.
- AC5: After logout, the refresh token no longer works.
- AC6: `GET /me` without a valid token returns `401`.
- AC7: Integration tests run against a real PostgreSQL and pass in CI.

## Out of scope
OAuth (Google/Apple), email verification, password reset, rate limiting. These are planned for later phases.
