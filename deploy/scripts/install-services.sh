#!/usr/bin/env bash
set -euo pipefail
if [[ "${EUID}" -ne 0 ]]; then echo "Run with sudo" >&2; exit 1; fi
DOMAIN="${1:-}"
if [[ ! "$DOMAIN" =~ ^[a-zA-Z0-9][a-zA-Z0-9.-]+$ ]] || [[ "$DOMAIN" == example.com ]]; then
 echo "Usage: sudo bash deploy/scripts/install-services.sh YOUR_DOMAIN" >&2; exit 1
fi
for cmd in nginx systemctl node npm psql; do
 command -v "$cmd" >/dev/null || { echo "Missing dependency: $cmd" >&2; exit 1; }
done
[[ -d /opt/mila/frontend && -d /opt/mila/backend ]] || { echo "Deploy repository to /opt/mila first" >&2; exit 1; }
[[ -s /etc/mila/backend.env && -s /etc/mila/frontend.env ]] || { echo "Populate /etc/mila/*.env first" >&2; exit 1; }
[[ -f /etc/systemd/system/mila-backend.service ]] && { echo "Backend unit already exists: backup first" >&2; exit 1; }
[[ -f /etc/systemd/system/mila-frontend.service ]] && { echo "Frontend unit already exists: backup first" >&2; exit 1; }
id mila >/dev/null 2>&1 || useradd --system --create-home --shell /usr/sbin/nologin mila
install -d -o mila -g mila -m 750 /opt/mila/backend/uploads
install -m 644 deploy/systemd/mila-backend.service /etc/systemd/system/mila-backend.service
install -m 644 deploy/systemd/mila-frontend.service /etc/systemd/system/mila-frontend.service
sed "s/__DOMAIN__/$DOMAIN/g" deploy/nginx/mila.conf.template > /etc/nginx/sites-available/mila
ln -sfn /etc/nginx/sites-available/mila /etc/nginx/sites-enabled/mila
nginx -t
systemctl daemon-reload
systemctl enable mila-backend mila-frontend
printf 'Services installed but NOT started. Build apps, run verified DB migrations, then:
'
printf '  sudo systemctl start mila-backend mila-frontend
  sudo systemctl reload nginx
'
printf '  sudo certbot --nginx -d %s
' "$DOMAIN"
