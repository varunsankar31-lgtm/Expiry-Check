#!/usr/bin/env bash
# ============================================================================
# Expiry Check — One-Click Launcher (macOS / Linux)
# Double-click or run: ./start.sh
# ============================================================================
set -e
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is required. Download it free at https://nodejs.org/"
  exit 1
fi

node commands.mjs start
