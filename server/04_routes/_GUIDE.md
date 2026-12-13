# Folder: 04_routes
**Purpose:** Exposes the clean HTTP API endpoints shared by both local/AI Studio Express and Vercel Serverless.
**Who touches this:** Developers

## What's Inside
- `_GUIDE.md` — Orientation guide for all backend HTTP endpoints.
- `index.ts` — Mounts `/health`, `/quota`, `/scan`, and a consistent JSON `404` handler onto one shared Express router.
- `healthRoute.ts` — Handles `GET /api/health` with backend readiness and daily limit info.
- `quotaRoute.ts` — Handles `GET /api/quota` to return the caller's remaining daily scan count.
- `scanRoute.ts` — Handles `POST /api/scan` (validates custom key, enforces quota, validates photo size/MIME, calls Gemini OCR, and maps errors cleanly).

## Connections
- **Receives from:** Incoming HTTP requests via `server.ts` and `api/index.ts`
- **Sends to:** Frontend UI (`src/lib/api.ts`)
