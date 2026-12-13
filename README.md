# Expiry Check

A mobile-first, offline-capable web application that scans product labels with Gemini Vision and calculates whether food, groceries, cosmetics, or medicines are still good to use—strictly in deterministic JavaScript.

> **Disclaimer**: AI may make mistakes — always verify printed expiry labels and physically inspect products before use. **Built via vibe coding with Gemini AI.**

Start with **[`00_START_HERE_MASTER_MAP.md`](./00_START_HERE_MASTER_MAP.md)** for the full visual blueprint, live platform links, and backend cross-reference map.

---

## Quick Start (Local Development)

1. **Install Node.js** (v20 or newer) from [nodejs.org](https://nodejs.org/).
2. **Optional — Enable AI Camera Scanning**:
   - Copy `.env.example` to `.env`.
   - Paste your free Gemini API key into `GEMINI_API_KEY=...` inside `.env`.
   - *(Library, Settings, sounds, and Q&A work immediately offline without an API key.)*
3. **Launch the App**:
   - **Windows**: Double-click `start.bat`
   - **macOS / Linux**: Run `./start.sh` in Terminal
   - **Or anywhere**: Run `node commands.mjs start`
4. Open **`http://localhost:3000`** in your browser.

---

## Everyday Commands

See [`01_DOCUMENTATION/COMMANDS.md`](./01_DOCUMENTATION/COMMANDS.md) for the complete command reference:

| Command | What It Does |
| :--- | :--- |
| `node commands.mjs start` | Installs packages on first run and starts the app on port 3000 |
| `node commands.mjs restart` | Stops any existing local server on port 3000, clears cache, and restarts |
| `node commands.mjs reset` | Clears build folders & Vite caches and reinstalls clean packages |
| `node commands.mjs build` | Compiles the optimized production build into `./dist` |
| `node commands.mjs check` | Verifies all TypeScript code across `src/`, `server/`, and `api/` |

---

## Architecture Highlights

- **Single Shared Backend Brain (`server/`)**: Four cleanly separated layers (`01_core`, `02_ai_engine`, `03_limits_and_keys`, `04_routes`) mounted identically by `server.ts` (AI Studio / Local) and `api/index.ts` (Vercel Serverless).
- **Mobile-Readable Filing System**: Every backend, API, and documentation folder begins with `_GUIDE.md` so it sorts to the top on GitHub and Google Drive.
- **Deterministic Offline Verdict Engine (`src/lib/verdict.ts`)**: Gemini only extracts 6 raw fields; JavaScript performs all expiry, MFG + shelf-life, and PAO math.
- **Automated Drive Mirror (`.github/workflows/sync-to-drive.yml`)**: Mirrors plain folders to Google Drive on every push to `main` while excluding `.git/`, `node_modules/`, `dist/`, and `.env*`.

---

## Support

Questions or feedback? Contact **i.am.random.guy.12345@gmail.com**.
