# Folder: api
**Purpose:** Provides the thin Vercel Serverless entry point that mounts the exact same Express router used locally and in Google AI Studio.
**Who touches this:** Developers

## What's Inside
- `_GUIDE.md` — Orientation guide for the Vercel serverless bridge.
- `index.ts` — Minimal Express adapter applying `trust proxy`, the shared JSON body limit, and `createApiRouter()` under `/api`.

## Connections
- **Receives from:** Incoming HTTP requests routed by `vercel.json` (`/api/*`)
- **Sends to:** `server/04_routes/index.ts` and back to Frontend UI
