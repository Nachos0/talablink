# Restore a PostgreSQL backup

This project uses hosted PostgreSQL. The one-shot `db-tool` container reads
`DIRECT_URL` from `deployment/.env.production`; PostgreSQL is not exposed on the VPS.

> **Warning:** restore can overwrite production data. Take a fresh backup and an
> IONOS snapshot, stop writes, and verify the target URL before continuing.

From the repository root:

```bash
cd deployment
sh backup-db.sh
docker compose --env-file .env.production stop app
docker compose --env-file .env.production run --rm db-tool sh -c \
  'pg_restore --clean --if-exists --no-owner --no-privileges \
  --dbname="$DIRECT_URL" /backups/talablink-YYYYMMDDTHHMMSSZ.dump'
docker compose --env-file .env.production up -d app
docker compose --env-file .env.production logs --tail=100 app
```

Replace the filename with the backup to restore. `--clean` is destructive: it drops
objects contained in the backup before recreating them. For a safer rehearsal, restore
to a new empty PostgreSQL database first.
