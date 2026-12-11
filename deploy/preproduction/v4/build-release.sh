#!/usr/bin/env bash
set -euo pipefail
# Explicit build on Ubuntu. Never touches DB, service units, or Nginx.
usage(){ echo 'Usage: bash build-release.sh --check|--apply /opt/mila';exit 2; }
[[ $# -eq 2 ]] || usage
MODE="$1";ROOT="$2"
[[ "$MODE" == --check || "$MODE" == --apply ]] || usage
[[ "$ROOT" == /opt/mila ]] || { echo 'Only /opt/mila is accepted; prevents accidental modification of a different tree.' >&2;exit 2; }
[[ -f "$ROOT/backend/package-lock.json" && -f "$ROOT/frontend/package-lock.json" ]] || { echo 'Source/lockfile missing' >&2;exit 1; }
command -v node >/dev/null && command -v npm >/dev/null || { echo 'Node/npm missing' >&2;exit 1; }
node -e 'if(Number(process.versions.node.split(".")[0])<22)process.exit(1)' || { echo 'Node.js >=22 required' >&2; exit 1; }
printf 'Planned operations: npm ci, npm run build for backend and frontend in %s\n' "$ROOT"
printf 'IMPORTANT: NEXT_PUBLIC_* must be configured BEFORE frontend build. This does NOT run migrations or restart services.\n'
if [[ "$MODE" == --check ]];then echo '[PASS] Dry-run readiness; no files changed';exit 0;fi
[[ "${MILA_CONFIRM_BUILD:-}" == 'YES' ]] || { echo 'Set MILA_CONFIRM_BUILD=YES explicitly for --apply' >&2;exit 2; }
[[ "$(id -un)" == mila ]] || { echo 'Run as dedicated mila user (not root)' >&2;exit 2; }
# systemd reads root-owned EnvironmentFile itself; do not require the service user to read root-only secrets.
# Pass build-time public frontend variables via the invoking process, not by sourcing secrets.
[[ "${SITE_URL:-}" == https://* ]] || { echo 'Set SITE_URL=https://... for the frontend build' >&2; exit 1; }
[[ "${NEXT_PUBLIC_API_URL:-}" == https://* ]] || { echo 'NEXT_PUBLIC_API_URL must be https' >&2;exit 1; }
( cd "$ROOT/backend" && npm ci && npm run build )
( cd "$ROOT/frontend" && npm ci && npm run build )
echo '[PASS] Builds finished; services were not restarted and migrations were not run.'
