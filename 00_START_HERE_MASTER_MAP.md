# 00 — Start Here: Expiry Check Master Map

Welcome to **Expiry Check**—a fast, mobile-first web app that scans product labels with Gemini Vision and calculates whether a product is still good to use, right on your device.

### What Expiry Check Scans & Does
- **What it scans:** Any product with a printed **Expiry / Best Before / Use By date**, **Manufacture (MFG) date + shelf life** (for example, *"24 months from MFG"*), or a **Period After Opening (PAO) open-jar symbol** (for example, `6M`, `12M` on skincare and cosmetics)—covering food, groceries, drinks, cosmetics, and medicines.
- **What it does:** Captures a live camera photo or gallery image, extracts only raw printed dates with Gemini Vision, runs deterministic expiry math offline in JavaScript (**Looks OK / Expired / Couldn't verify**), stores saved items privately in on-device IndexedDB, and exports shareable PNG safety cards.

---

## Live Access Points (4 Connected Platforms)

| Platform | Purpose | Link |
| :--- | :--- | :--- |
| **Google AI Studio App** | Live cloud preview & workspace | [Open AI Studio Preview](https://ais-dev-3kq2qrrzphdtce462ioqxp-500068138366.asia-east1.run.app) |
| **Vercel Live Website** | Public serverless production app | `[PLACEHOLDER — Paste your live Vercel URL, e.g. https://expiry-check.vercel.app]` |
| **GitHub Repository** | Source of truth & version history | `[PLACEHOLDER — Paste your GitHub repository URL, e.g. https://github.com/your-username/expiry-check]` |
| **Google Drive Mirror** | Plain-folder mobile-readable backup | `[PLACEHOLDER — Paste your Google Drive Expiry-Check folder link]` |

---

## Architecture Cross-Reference Table (`BE-01` to `BE-06`)

| Ref ID | Layer / Module | Exact Folder / File Path | Plain-English Responsibility | Status |
| :--- | :--- | :--- | :--- | :--- |
| **BE-01** | Core Runtime Config | `server/01_core/runtimeConfig.ts` | Port, 7/day limit, Gemini model, 12 MB body limit, MIME allowlist, and safe server key lookup | `VERIFIED` |
| **BE-02** | Gemini Vision AI Engine | `server/02_ai_engine/` (`ocrPrompt.ts`, `labelNormalizer.ts`, `geminiClient.ts`) | Isolated OCR prompt, UTC calendar date sanitizers, schema-enforced Gemini client, and 650 ms transient retry | `VERIFIED` |
| **BE-03** | Limits & Custom Key Guard | `server/03_limits_and_keys/` (`keyValidator.ts`, `quotaStore.ts`) | In-memory `x-user-api-key` validation and pluggable 7/day local-midnight quota store | `VERIFIED` |
| **BE-04** | Shared HTTP API Routes | `server/04_routes/` (`index.ts`, `healthRoute.ts`, `quotaRoute.ts`, `scanRoute.ts`) | Clean Express handlers for `GET /api/health`, `GET /api/quota`, `POST /api/scan`, and JSON `404` | `VERIFIED` |
| **BE-05** | 3-Platform Runtime Bridges | `server.ts`, `api/index.ts`, `vercel.json`, `tsconfig.json` | Single shared router mounted identically on AI Studio/Local and Vercel Serverless | `VERIFIED` |
| **BE-06** | Docs, Client Hooks & Cloud Mirror | `01_DOCUMENTATION/`, `.github/workflows/sync-to-drive.yml`, `src/lib/preferences.ts`, `src/lib/api.ts` | Mobile-readable `_GUIDE.md` files, optional self-hosted header hook, and automated Google Drive sync | `VERIFIED` |

---

## Where To Go Next

- **Want to read how every folder works on your phone?** Open any `_GUIDE.md` at the top of `server/`, `api/`, or `01_DOCUMENTATION/`.
- **Want to read or tune the AI label prompt?** Open [`server/02_ai_engine/ocrPrompt.ts`](./server/02_ai_engine/ocrPrompt.ts).
- **Want to trace a photo from camera to saved Library card?** Open [`01_DOCUMENTATION/data_flow_diagram.md`](./01_DOCUMENTATION/data_flow_diagram.md).
- **Want the command list or audit checklist?** Open [`01_DOCUMENTATION/COMMANDS.md`](./01_DOCUMENTATION/COMMANDS.md) and [`01_DOCUMENTATION/audit_checklist.md`](./01_DOCUMENTATION/audit_checklist.md).
