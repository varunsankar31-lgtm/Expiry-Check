#!/usr/bin/env bash
# Simple wrapper for all Expiry Check commands (start | restart | reset | build | check)
set -e
cd "$(dirname "$0")"
node commands.mjs "$@"
