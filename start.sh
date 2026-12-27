#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

started=$(date +%s%3N)
node --check game.js
node build.js
mkdir -p "${OPENCODE_WEB_DIR:?}"
printf '{"project":"%s","directory":"%s/dist"}\n' "$(pwd)" "$(pwd)" > "${OPENCODE_WEB_DIR}/deployment-output.json"

PORT="${PORT:-3000}" exec /usr/bin/time -p node server.js
