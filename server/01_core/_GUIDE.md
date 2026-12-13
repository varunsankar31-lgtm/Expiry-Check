# Folder: 01_core
**Purpose:** Centralizes environment-driven server settings, payload caps, image MIME rules, and server API key lookup.
**Who touches this:** Developers

## What's Inside
- `_GUIDE.md` — Orientation guide for core server configuration.
- `runtimeConfig.ts` — Exports `PORT`, `DAILY_SCAN_LIMIT` (7), `GEMINI_MODEL`, `JSON_BODY_LIMIT`, `MAX_IMAGE_BASE64_LENGTH`, `ALLOWED_MIME_TYPES`, and placeholder-safe `getServerGeminiApiKey()`.

## Connections
- **Receives from:** Process environment variables (`.env` / host Secrets)
- **Sends to:** `server.ts`, `api/index.ts`, `server/02_ai_engine/`, `server/03_limits_and_keys/`, and `server/04_routes/`
