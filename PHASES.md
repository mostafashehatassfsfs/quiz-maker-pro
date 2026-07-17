# Quiz Maker Pro — Phases

## ✅ Phase 1 — Database Layer
- PostgreSQL pool (20 connections, slow-query log)
- Normalized relational schema (11 tables + indexes)
- Repository pattern — direct SQL, no full-table loads, no JSONB blobs
- Auto-migrations on startup + plans seed
- Migration script from `db.json` → new schema

## ✅ Phase 2 — API Routes
- Modular Express routers: `/api/auth`, `/api/teacher`, `/api/student`, `/api/upload`
- Zod input validation + rate limiting (100 req/min)
- Helmet + CORS + JWT secret caching
- Admin check via `ADMIN_EMAILS` env var
- All original endpoints preserved

## ✅ Phase 3 — Caching + Files
- **Redis cache-aside**: auto-connects if `REDIS_URL` is set, graceful fallback
- **S3 file uploads**: `@aws-sdk/client-s3` + multer, local fallback when S3 unconfigured
  - Endpoints: `POST /api/upload/image`, `POST /api/upload/file`
  - Validates file types, limits to 10MB
- **Cache invalidation**: all write endpoints auto-invalidate related cache keys
- **Presigned URLs** for private S3 files

## ✅ Phase 4 — Infrastructure
- **Docker multi-stage build**: base → deps → build → production (tini + non-root user)
- **docker-compose.yml**: PostgreSQL 16 + Redis 7 + app (health checks, depends_on)
- **Nginx config**: SSL, gzip, rate limiting, long cache for assets, SPA fallback
- **Structured logger**: request IDs, slow-query warning, error tracking
- **Health check**: `/api/health` endpoint + Docker HEALTHCHECK

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | ✅ | — | PostgreSQL connection string |
| `REDIS_URL` | ❌ | — | Redis connection (caching disabled if absent) |
| `JWT_SECRET` | ❌ | auto-generated | JWT signing key |
| `ADMIN_EMAILS` | ❌ | — | Comma-separated admin emails |
| `PORT` | ❌ | 3001 | Server port |
| `S3_REGION` | ❌ | auto | S3 region |
| `S3_ENDPOINT` | ❌ | — | S3-compatible endpoint (DO Spaces, R2) |
| `S3_ACCESS_KEY` | ❌ | — | S3 access key |
| `S3_SECRET_KEY` | ❌ | — | S3 secret key |
| `S3_BUCKET` | ❌ | quiz-maker | S3 bucket name |
| `S3_PUBLIC_URL` | ❌ | — | Public CDN URL for S3 files |

## How to Deploy on Railway

```bash
# 1. Copy frontend from old project:
#    src/ public/ index.html vite.config.ts

# 2. Install deps
npm install

# 3. Set env vars in Railway Dashboard:
#    DATABASE_URL, ADMIN_EMAILS, (optional: REDIS_URL, S3_*)

# 4. Deploy (railway.toml auto-detected):
#    Build:  npm run build
#    Start:  node dist/server.cjs

# 5. Migrate old data (one-time):
npm run seed
```

## Local Dev with Docker

```bash
docker compose up --build
# App at http://localhost:3001
```
