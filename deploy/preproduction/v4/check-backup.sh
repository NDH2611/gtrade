#!/usr/bin/env bash
set -euo pipefail
# Read-only integrity inspection; NEVER restores or deletes data.
[[ $# -ge 1 && $# -le 2 ]] || { echo 'Usage: bash check-backup.sh DB_DUMP [UPLOADS_TAR_GZ]' >&2;exit 2; }
command -v pg_restore >/dev/null || { echo 'pg_restore missing' >&2; exit 1; }
[[ -r "$1" ]] || { echo 'Dump not readable' >&2; exit 1; }
pg_restore --list "$1" > /dev/null
printf '[PASS] pg_restore can parse PostgreSQL custom-format dump\n'
if [[ $# -eq 2 ]];then
 [[ -r "$2" ]] || { echo 'Uploads archive unreadable' >&2; exit 1; }
 tar -tzf "$2" > /dev/null
 printf '[PASS] uploads tarball manifest readable\n'
fi
echo '[INFO] Format checks are NOT equivalent to a successful restoration. Test restoring into a separate DB.'
