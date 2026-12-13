# Folder: 02_ai_engine
**Purpose:** Encapsulates everything that talks to Gemini Vision so the AI prompt, output sanitization, and SDK calls stay cleanly separated.
**Who touches this:** Developers / Non-Coders (safe to read or edit `ocrPrompt.ts`)

## What's Inside
- `_GUIDE.md` — Orientation guide for the Gemini Vision OCR layer.
- `ocrPrompt.ts` — Plain-English Gemini Vision system instruction for reading raw printed label dates only.
- `labelNormalizer.ts` — Pure sanitizers validating real UTC calendar dates (1990–2100), positive month numbers, clean product names, and confidence levels.
- `geminiClient.ts` — Initializes `@google/genai`, enforces the JSON response schema with `ThinkingLevel.MINIMAL`, and retries once after 650 ms on transient errors.

## Connections
- **Receives from:** `server/04_routes/scanRoute.ts` and `server/01_core/runtimeConfig.ts`
- **Sends to:** Google Gemini Vision API and back to `server/04_routes/scanRoute.ts`
