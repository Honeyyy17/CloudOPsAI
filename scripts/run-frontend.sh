#!/usr/bin/env bash
# Run the CloudOps AI frontend locally (Vite dev server on :5173).
set -euo pipefail
cd "$(dirname "$0")/../frontend"
if [ ! -d node_modules ]; then
  npm ci || npm install
fi
export VITE_API_URL="${VITE_API_URL:-http://localhost:8000}"
exec npm run dev
