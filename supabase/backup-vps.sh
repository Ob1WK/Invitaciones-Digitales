#!/bin/sh
set -eu

deploy_dir=${SUPABASE_DEPLOY_DIR:-/opt/invitaciones-supabase/project}
backup_dir=${SUPABASE_BACKUP_DIR:-/var/backups/invitaciones-digitales}
stamp=$(date -u +%Y%m%dT%H%M%SZ)

umask 077
mkdir -p "$backup_dir"

docker exec supabase-db pg_dump -U postgres -d postgres -Fc \
  > "$backup_dir/database-$stamp.dump"
tar -C "$deploy_dir/volumes" -czf "$backup_dir/storage-$stamp.tar.gz" storage

find "$backup_dir" -maxdepth 1 -type f \
  \( -name 'database-*.dump' -o -name 'storage-*.tar.gz' \) \
  -mtime +7 -delete
