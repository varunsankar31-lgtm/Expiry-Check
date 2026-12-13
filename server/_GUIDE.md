# Folder: server
**Purpose:** Houses the single shared Expiry Check backend brain used identically by Google AI Studio, local runs, and Vercel Serverless.
**Who touches this:** Developers / Non-Coders (for reading folder guides and AI prompt rules)

## What's Inside
- `_GUIDE.md` — Top-level map of the four backend layers.
- `01_core/` — Runtime settings, scan limits, Gemini model name, and MIME/size guardrails.
- `02_ai_engine/` — Isolated Gemini Vision OCR prompt, field sanitizers, and SDK client.
- `03_limits_and_keys/` — In-memory custom key header validation and pluggable daily quota store.
- `04_routes/` — Express HTTP route handlers (`/api/health`, `/api/quota`, `/api/scan`, and JSON `404`).

## Connections
- **Receives from:** `server.ts` (AI Studio / Local) and `api/index.ts` (Vercel Serverless)
- **Sends to:** Google Gemini Vision API and Frontend UI (`src/lib/api.ts`)
