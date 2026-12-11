#!/usr/bin/env bash
set -euo pipefail
# Never writes /etc/nginx. Only creates rendered config in an explicit output path.
if [[ $# -ne 3 ]]; then echo 'Usage: bash render-nginx.sh DOMAIN REPO_ROOT OUTPUT_FILE' >&2; exit 2; fi
DOMAIN="$1";ROOT="$2";OUT="$3"
if [[ ! "$DOMAIN" =~ ^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)+$ ]] || [[ "$DOMAIN" == example.com ]]; then
 echo 'Invalid domain' >&2;exit 2
fi
TEMPLATE="$ROOT/deploy/nginx/mila.conf.template"
[[ -f "$TEMPLATE" ]] || { echo 'Missing Nginx template' >&2;exit 1; }
[[ ! -e "$OUT" ]] || { echo 'Output exists; refusing overwrite' >&2;exit 1; }
[[ -d "$(dirname "$OUT")" ]] || { echo 'Output directory missing' >&2;exit 1; }
sed "s/__DOMAIN__/$DOMAIN/g" "$TEMPLATE" > "$OUT"
if grep -q '__DOMAIN__' "$OUT"; then rm -f "$OUT"; echo 'Placeholder remains' >&2;exit 1;fi
printf '[PASS] Rendered %s; NOT installed in Nginx\n' "$OUT"
