# Expiry Check — Plain-English Data Flow Diagram

How a product label photo travels from your phone camera to a saved Library card—without ever letting the AI guess a safety verdict.

```text
[1. PHONE CAMERA OR GALLERY]
  User snaps or picks a label photo in ScannerScreen (src/components/ScannerScreen.tsx)
           │
           ▼
[2. BROWSER API CLIENT]
  src/lib/api.ts sends POST /api/scan with:
    • imageBase64 + mimeType
    • X-Local-Date  (user's local calendar date for midnight reset)
    • X-Client-Id   (anonymous on-device quota identifier)
    • X-User-Api-Key (optional, only if saved locally on self-hosted setups)
           │
           ▼
[3. PLATFORM ENTRY BRIDGE (IDENTICAL ROUTER EVERYWHERE)]
  • Local / Google AI Studio  ──► server.ts          ──┐
  • Vercel Free Hosting       ──► api/index.ts       ──┴──► server/04_routes/index.ts
           │
           ▼
[4. SCAN ROUTE GUARDRAILS]
  server/04_routes/scanRoute.ts
    1) keyValidator.ts  ──► Validates optional x-user-api-key in memory (400 if malformed)
    2) quotaStore.ts    ──► Enforces 7 scans/day on server key (429 if limit reached; bypassed for valid custom key)
    3) runtimeConfig.ts ──► Checks MIME allowlist & 10.5M base64 size ceiling (413 if too large)
           │
           ▼
[5. GEMINI VISION OCR ENGINE]
  server/02_ai_engine/
    • ocrPrompt.ts       ──► Strict instruction: read ONLY printed fields, never judge safety
    • geminiClient.ts    ──► Calls Gemini Vision with JSON schema + 650ms retry on transient errors
    • labelNormalizer.ts ──► Verifies real UTC calendar dates (1990–2100), positive months, clean name & confidence
           │
           ▼  Returns ONLY 6 raw JSON fields + updated quota
[6. DETERMINISTIC JAVASCRIPT VERDICT MATH (OFFLINE-SAFE)]
  src/lib/verdict.ts calculates the verdict strictly in JavaScript:
    a) Printed expiry date vs. today
    b) Manufacture date + shelf life months vs. today
    c) PAO open-jar months (asks user "When did you open it?")
    d) Missing, blurry, low-confidence, or conflicting data ──► "Couldn't verify"
           │
           ▼
[7. VERDICT OVERLAY, PRIVATE LIBRARY & PNG SAFETY CARD]
  • VerdictOverlay shows Looks OK (#10B981) / Expired (#EF4444) / Couldn't verify (#F59E0B)
  • Tapping "Save to Library" writes privately to browser IndexedDB (src/lib/db.ts)
  • LibraryScreen lets users rename, delete, or export a shareable PNG safety card
```
