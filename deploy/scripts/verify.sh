#!/usr/bin/env bash
set -euo pipefail
DOMAIN="${1:?Usage: bash deploy/scripts/verify.sh yourdomain.com}"
for path in / /about /products /markets /news /contact /privacy /terms /robots.txt /sitemap.xml /api/v1/health; do
 code=$(curl -sS -L -o /dev/null -w '%{http_code}' --max-time 20 "https://$DOMAIN$path")
 printf '%-27s %s
' "$path" "$code"
 [[ "$code" == 200 ]] || exit 1
done
curl -sS "https://$DOMAIN/robots.txt" | head -30
printf '
Verify real Product/News slugs appear in sitemap; verify contact and admin manually.
'
