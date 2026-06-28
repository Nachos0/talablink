#!/bin/sh
set -eu

cd "$(dirname "$0")"
mkdir -p backups
file="talablink-$(date -u +%Y%m%dT%H%M%SZ).dump"
docker compose --env-file .env.production run --rm \
  -e "BACKUP_FILE=$file" db-tool sh -c \
  'pg_dump --no-owner --no-privileges --format=custom --file="/backups/$BACKUP_FILE" "$DIRECT_URL"'
echo "Backup created: deployment/backups/$file"
