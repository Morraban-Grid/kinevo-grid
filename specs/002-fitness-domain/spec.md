# 002 — Fitness domain

## Goal
Authenticated users can browse workouts and nutrition plans, log completed workout sessions and see their weekly progress.

## User stories
- As a user I can browse the workout catalog and see each workout's exercises.
- As a user I can log that I completed a workout.
- As a user I can review my past sessions.
- As a user I can see my last 7 days of activity and my current streak.
- As a user I can browse nutrition plans and their meals.

## Requirements
- R1: All endpoints in this feature require a valid access token (`401` otherwise).
- R2: `GET /workouts` lists the catalog; each workout has `level` (`beginner|intermediate|advanced`), its ordered exercises and `total_duration_minutes` (sum of its exercises).
- R3: `GET /workouts/{id}` returns one workout, or `404`.
- R4: `POST /sessions` logs a session for the caller. `duration_minutes` is optional (1–600) and defaults to the workout's total duration. Unknown workout → `404`; invalid duration → `422`.
- R5: `GET /sessions?limit=N` lists the caller's own sessions, newest first. `limit` is 1–100, default 20; other values → `422`.
- R6: `GET /stats/weekly` returns exactly 7 daily entries (UTC dates, oldest first, ending today) with `minutes_trained` and `workouts`, plus a summary: `total_workouts`, `total_minutes`, `current_streak_days`.
- R7: The streak counts consecutive UTC days with at least one session, ending today, or ending yesterday if there is none today. It is capped at 366.
- R8: `GET /nutrition/plans` lists plans with their items (`goal`: `energy|muscle|weight-loss|balance`) and `total_calories` (sum of items).
- R9: Catalog data (workouts, exercises, nutrition plans) is seeded by migrations, based on the original prototype's mock data.
- R10: Users only ever see their own sessions and statistics.

## Acceptance criteria
- AC1: The seeded catalog contains 3 workouts and 2 nutrition plans.
- AC2: A session logged without a duration uses the workout's total duration.
- AC3: Two users logging sessions never see each other's sessions or stats.
- AC4: After logging 30 + 20 minutes today, the last weekly entry shows 50 minutes and 2 workouts, and the streak is 1.
- AC5: The streak function is unit-tested for: no sessions, today only, yesterday only, a gap, and a long run.
- AC6: All new endpoints return `401` without a token.

## Out of scope
Custom user-created workouts, editing or deleting sessions, time zones other than UTC, push notifications.
