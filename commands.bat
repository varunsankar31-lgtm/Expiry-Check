@echo off
REM Simple wrapper for all Expiry Check commands (start | restart | reset | build | check)
cd /d "%~dp0"
node commands.mjs %*
