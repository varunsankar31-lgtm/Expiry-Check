# Folder: 03_limits_and_keys
**Purpose:** Protects the shared server Gemini key with a 7-scans-per-day limit and safely validates optional custom key headers in memory.
**Who touches this:** Developers

## What's Inside
- `_GUIDE.md` — Orientation guide for quota enforcement and key validation.
- `keyValidator.ts` — Reads and format-checks optional `x-user-api-key` headers strictly in memory without logging or persisting them.
- `quotaStore.ts` — Tracks daily per-user scan usage with local-timezone midnight resets behind a pluggable `QuotaStore` interface ready for Redis or Firestore.

## Connections
- **Receives from:** `server/04_routes/quotaRoute.ts`, `server/04_routes/scanRoute.ts`, and `server/01_core/runtimeConfig.ts`
- **Sends to:** `server/04_routes/quotaRoute.ts` and `server/04_routes/scanRoute.ts`
