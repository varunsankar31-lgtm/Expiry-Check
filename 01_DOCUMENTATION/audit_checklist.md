# Expiry Check — Backend & 3-Platform Audit Checklist

Cross-referenced verification log mapping directly to **`00_START_HERE_MASTER_MAP.md`** (`BE-01` through `BE-06`).

| Ref ID | Area | Verification Rule | Target Path(s) | Status |
| :--- | :--- | :--- | :--- | :--- |
| **BE-01** | Core Runtime Config | Exports `PORT`, `DAILY_SCAN_LIMIT` (7), `GEMINI_MODEL`, `JSON_BODY_LIMIT` (`12mb`), `MAX_IMAGE_BASE64_LENGTH`, `ALLOWED_MIME_TYPES`, and `getServerGeminiApiKey()` with placeholder rejection. | `server/01_core/runtimeConfig.ts` | `[x] Verified` |
| **BE-02** | Gemini Vision Engine | OCR prompt isolated in `ocrPrompt.ts`; strict UTC date/number/name/confidence sanitizers in `labelNormalizer.ts`; `ThinkingLevel.MINIMAL`, JSON schema, and single 650 ms transient retry in `geminiClient.ts`. | `server/02_ai_engine/` | `[x] Verified` |
| **BE-03** | Limits & Keys | In-memory `x-user-api-key` validation (never logged or saved on server) plus pluggable `QuotaStore` with ±1 day UTC-bounded local midnight reset and `X-Client-Id`/IP keying. | `server/03_limits_and_keys/` | `[x] Verified` |
| **BE-04** | Shared HTTP Routes | Split into `healthRoute.ts`, `quotaRoute.ts`, `scanRoute.ts`, and assembled in `index.ts` with `Cache-Control: no-store`, clean error status mapping (`400`/`403`/`413`/`429`/`502`/`503`/`500`), and JSON `404`. | `server/04_routes/` | `[x] Verified` |
| **BE-05** | 3-Platform Bridges | Single source of truth mounted by both `server.ts` (AI Studio/Local) and `api/index.ts` (Vercel Serverless) with `vercel.json` SPA/API rewrites and `tsconfig.json` covering `api/`. | `server.ts`, `api/index.ts`, `vercel.json`, `tsconfig.json` | `[x] Verified` |
| **BE-06** | Zero-ZIP, Docs & Sync | Removed `scripts/zip-builder.mjs`, `api/scan.js`, `/api/download-zip`, ZIP archives, and `pack` command; every folder starts with `_GUIDE.md`; every backend `.ts` file has the 4-line Human Header and stays under 150 lines; GitHub Actions mirrors plain folders to Google Drive. | `00_START_HERE_MASTER_MAP.md`, `01_DOCUMENTATION/`, `.github/workflows/sync-to-drive.yml`, `src/lib/preferences.ts`, `src/lib/api.ts` | `[x] Verified` |
