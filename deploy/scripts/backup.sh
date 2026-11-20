#!/usr/bin/env bash
set -euo pipefail
[[ "$EUID" == 0 ]] || { echo 'Run with sudo' >&2; exit 1; }
DEST="${1:-/var/backups/mila}"
install -d -m 700 "$DEST"
STAMP=$(date -u +%Y%m%d-%H%M%S)
# Works with local PostgreSQL configured for peer authentication for postgres OS account.
sudo -u postgres pg_dump -Fc mila_global > "$DEST/db-$STAMP.dump"
chmod 600 "$DEST/db-$STAMP.dump"
if [[ -d /opt/mila/backend/uploads ]]; then
 tar -czf "$DEST/uploads-$STAMP.tar.gz" -C /opt/mila/backend uploads
 chmod 600 "$DEST/uploads-$STAMP.tar.gz"
fi
printf 'Backup in %s at %s (copy off-server and test restoration)
' "$DEST" "$STAMP"
