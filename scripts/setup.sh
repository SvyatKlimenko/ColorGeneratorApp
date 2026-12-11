#!/usr/bin/env bash
# Build and start the app in Docker. Safe to re-run.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env ] || cp .env.example .env
docker compose up -d --build
port=$(grep -E '^APP_PORT=' .env | cut -d= -f2)
echo "Color Generator is running on http://${port/#:/localhost:}/"
