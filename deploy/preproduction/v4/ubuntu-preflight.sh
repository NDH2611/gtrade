#!/usr/bin/env bash
set -euo pipefail
# Read-only Ubuntu deployment readiness. No sudo; no automatic installation.
ROOT="${1:-/opt/mila}"
pass=0; fail=0
check(){ if "$@" >/dev/null 2>&1; then printf '[PASS] %s\n' "$*"; pass=$((pass+1)); else printf '[FAIL] %s\n' "$*"; fail=$((fail+1)); fi; }
printf 'MILA Ubuntu preflight (read-only), root=%s\n' "$ROOT"
for c in bash node npm python3 git nginx systemctl psql pg_dump pg_restore tar curl; do check command -v "$c"; done
check test -f "$ROOT/backend/package-lock.json"
check test -f "$ROOT/frontend/package-lock.json"
check test -f "$ROOT/deploy/nginx/mila.conf.template"
check test -f /etc/mila/backend.env
check test -f /etc/mila/frontend.env
if command -v node >/dev/null 2>&1; then
 check node -e 'if(Number(process.versions.node.split(".")[0])<22)process.exit(1)'
fi
if [[ -f /etc/mila/backend.env ]]; then
 perms=$(stat -c %a /etc/mila/backend.env)
 if [[ "$perms" == 600 || "$perms" == 400 ]]; then echo '[PASS] backend env restrictive file mode'; pass=$((pass+1)); else echo '[FAIL] backend env should be 600 or 400'; fail=$((fail+1)); fi
fi
if [[ -f /etc/mila/frontend.env ]]; then
 perms=$(stat -c %a /etc/mila/frontend.env)
 if [[ "$perms" == 600 || "$perms" == 400 ]]; then echo '[PASS] frontend env restrictive file mode'; pass=$((pass+1)); else echo '[FAIL] frontend env should be 600 or 400'; fail=$((fail+1)); fi
fi
printf 'TOTAL: %d PASS / %d FAIL\n' "$pass" "$fail"
((fail==0))
