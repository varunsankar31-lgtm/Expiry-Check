@echo off
REM ============================================================================
REM Expiry Check — One-Click Launcher (Windows)
REM Double-click this file to install (first run) and open Expiry Check!
REM ============================================================================
cd /d "%~dp0"

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo Node.js is required. Download it free at https://nodejs.org/
  pause
  exit /b 1
)

node commands.mjs start
pause
