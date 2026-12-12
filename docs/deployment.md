# Deployment

The project ships the pieces needed to deploy, but it has **not** been deployed to any cloud provider.
Choosing a provider, domain and budget is up to the repository owner.

## 1. API + database (any Docker host)

```bash
cp .env.example .env.prod
# Edit .env.prod: strong POSTGRES_PASSWORD, JWT_SECRET (openssl rand -hex 32),
# CORS_ALLOWED_ORIGINS=https://your-web-app.example.com, API_PORT, ...

docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
curl http://localhost:8080/health/ready
```

- Migrations run automatically on startup.
- Put a reverse proxy (Caddy, Nginx, a cloud load balancer) in front of port 8080 for HTTPS.
- Back up the `db-data` volume (or use a managed PostgreSQL and point `DATABASE_URL` at it).

### Platform-as-a-service (Fly.io, Railway, Render, ...)

Build from `backend/Dockerfile`, set these environment variables and attach a PostgreSQL instance:

| Variable | Example |
|---|---|
| `DATABASE_URL` | `postgres://user:password@host:5432/kinevo` |
| `JWT_SECRET` | 64 hex characters |
| `CORS_ALLOWED_ORIGINS` | `https://your-web-app.example.com` |
| `PORT` | the port the platform expects (default `8080`) |

Use `/health` as the liveness check and `/health/ready` as the readiness check.

## 2. Web build

```bash
cd mobile
npm ci
EXPO_PUBLIC_API_URL=https://api.example.com npm run export:web
# Upload the generated dist/ folder to any static host (Netlify, Vercel, S3 + CDN, ...)
```

The API URL is baked in at build time. Serve `index.html` for unknown paths (single-page app) and add the
site's origin to `CORS_ALLOWED_ORIGINS`.

## 3. iOS and Android

Native store builds use [EAS Build](https://docs.expo.dev/build/introduction/) and are out of scope for
this repository. Before building, set `EXPO_PUBLIC_API_URL` to the public HTTPS API URL and update the
bundle identifiers in `mobile/app.json` (`com.kinevogrid.app` is a placeholder).

For quick tests on a real phone during development, use Expo Go and point `EXPO_PUBLIC_API_URL` at your
computer's LAN address.
