# Expiry Check — Command Reference

Everything you need to start, restart, reset, build, or type-check this project is handled by **`commands.mjs`** (with one-click launchers `start.bat` and `start.sh`).

---

## Available Commands

### 1. Start the App
```bash
node commands.mjs start
# Windows shortcut:  start.bat        (or commands.bat start)
# macOS/Linux:       ./start.sh       (or ./commands.sh start)
# npm shortcut:      npm run dev
```
Installs packages on first run and starts the local server on `http://localhost:3000`.

### 2. Restart Cleanly
```bash
node commands.mjs restart
# Windows shortcut:  commands.bat restart
# macOS/Linux:       ./commands.sh restart
# npm shortcut:      npm run restart
```
Stops any stuck local process using port 3000, clears Vite's cache, and launches a fresh instance.

### 3. Reset Project State
```bash
node commands.mjs reset
# Windows shortcut:  commands.bat reset
# macOS/Linux:       ./commands.sh reset
# npm shortcut:      npm run reset
```
Removes old `dist/` and Vite caches and runs a fresh `npm install` without deleting your source code or `.env`.

### 4. Build for Production
```bash
node commands.mjs build
# npm shortcut:      npm run build
```
Compiles the offline PWA and production frontend bundle into `./dist`.

### 5. TypeScript Check
```bash
node commands.mjs check
# npm shortcut:      npm run check
```
Verifies all TypeScript files across `src/`, `server/`, `api/`, `server.ts`, and `vite.config.ts` compile cleanly with zero errors.
