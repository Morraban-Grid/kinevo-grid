# 003 — Plan

## Stack
- Expo (managed workflow) + TypeScript, **expo-router** for file-based navigation (works on iOS, Android and web).
- **openapi-typescript** generates `src/api/schema.d.ts` from `specs/openapi.yaml`; **openapi-fetch** provides the typed client.
- **TanStack Query** for server state (caching, loading and error states, invalidation).
- A small React context for auth state; tokens live in a storage abstraction (`SecureStore` / `localStorage`).
- No chart library: the weekly chart is built from `View`s, which keeps it identical on every platform.

## Structure
```
mobile/
  src/
    app/                expo-router routes
      _layout.tsx       providers + auth gate (Stack.Protected)
      login.tsx
      (tabs)/           index, workouts, stats, nutrition, settings
      workout/[id].tsx
    api/                schema.d.ts (generated), client.ts, session.ts, hooks.ts
    auth/               AuthProvider, token storage
    components/         Screen, ui (Card, Button, state views), BarChart
    format.ts, theme.ts
```

## Auth client design
- `client.ts` wraps `fetch`: attaches the bearer token; on `401` it calls `refreshSession()` once (single-flight promise), stores the new tokens and retries; on failure it clears tokens and notifies the auth context.
- The refresh logic lives in `session.ts`, free of React and storage specifics, so it is unit-tested with a fake fetch and storage.

## Backend change
`tower-http` CORS layer driven by `CORS_ALLOWED_ORIGINS`; covered by an integration test.

## Docker
`mobile/Dockerfile` (Node 22) runs `expo start --web` on port 8081 with the source bind-mounted for hot reload; the API URL is passed through `EXPO_PUBLIC_API_URL`.

## Testing
Jest unit tests for the session/refresh logic and pure helpers; type-check and web export in CI.
