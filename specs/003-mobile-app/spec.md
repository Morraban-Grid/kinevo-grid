# 003 — Mobile app

## Goal
A React Native (Expo) app for iOS, Android and web that consumes the Kinevo API: authentication, workouts, progress and nutrition.

## User stories
- As a visitor I can create an account or log in, and I stay logged in after restarting the app.
- As a user I can see today's activity and my weekly progress on a Home screen.
- As a user I can browse workouts, open one to see its exercises and mark it as completed.
- As a user I can see a weekly activity chart and my streak.
- As a user I can browse nutrition plans.
- As a user I can log out.

## Screens
| Screen | Route | Content |
|---|---|---|
| Auth | `/login` | Email + password; toggle between "Log in" and "Create account"; inline error messages |
| Home | `/(tabs)/` | Greeting, today's minutes, streak, weekly total, shortcut to workouts |
| Workouts | `/(tabs)/workouts` | List with level badge and duration |
| Workout detail | `/workout/[id]` | Description, ordered exercises, "Complete workout" button |
| Stats | `/(tabs)/stats` | 7-day bar chart, totals, streak |
| Nutrition | `/(tabs)/nutrition` | Plans with items and calories |
| Settings | `/(tabs)/settings` | Account email, "Log out" |

## Requirements
- R1: Unauthenticated users are redirected to the auth screen; authenticated users never see it.
- R2: Access and refresh tokens are persisted (SecureStore on iOS/Android, `localStorage` on web) and restored at startup.
- R3: When a request returns `401`, the client refreshes the session once and retries; if the refresh fails, the user is logged out. Concurrent requests share a single refresh call.
- R4: The API base URL comes from `EXPO_PUBLIC_API_URL` (default `http://localhost:8080`).
- R5: API types are generated from `specs/openapi.yaml`; no hand-written duplicates of the contract.
- R6: Every data screen shows loading, error (with retry) and empty states.
- R7: Completing a workout refreshes sessions and stats.
- R8: All user-facing text is in English.
- R9: Interactive elements have accessibility labels/roles and a minimum 44 pt touch target.
- R10: The backend allows cross-origin requests from the origins listed in `CORS_ALLOWED_ORIGINS` (comma-separated, default `http://localhost:8081`), so the web build can call it.
- R11: The Expo dev server runs in Docker (`docker compose up mobile`) and serves the web build on `http://localhost:8081`.

## Acceptance criteria
- AC1: Registering in the app lands on Home with the user's data.
- AC2: Reloading the page keeps the session.
- AC3: Expiring the access token transparently refreshes (covered by a unit test of the client).
- AC4: Completing a workout increases the weekly total shown on Stats and Home.
- AC5: Logging out returns to the auth screen and clears stored tokens.
- AC6: `tsc --noEmit`, unit tests and `expo export --platform web` succeed in CI.
- AC7: The backend answers a CORS preflight from an allowed origin and not from others.

## Out of scope
Push notifications, offline mode, OAuth buttons, dark mode, internationalization, app store builds (EAS).
