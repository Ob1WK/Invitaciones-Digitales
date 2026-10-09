#!/usr/bin/env bash
set -euo pipefail
umask 077
backup_dir=/var/backups/invitaciones-postgres
install -d -m 700 "$backup_dir"
temporary=$(mktemp "$backup_dir/.backup-XXXXXX")
trap 'rm -f -- "$temporary"' EXIT
runuser -u postgres -- pg_dump -Fc invitaciones > "$temporary"
mv -- "$temporary" "$backup_dir/invitaciones-$(date -u +%Y%m%d-%H%M%S).dump"
find "$backup_dir" -maxdepth 1 -type f -name 'invitaciones-*.dump' -mtime +14 -delete
