# TalabLink deployment-ready report

Completed: 2026-06-29  
Target: IONOS Ubuntu VPS, 2 vCPU, 2 GB RAM, 90 GB NVMe

## Result

TalabLink is prepared for a low-memory Docker Compose deployment with two always-on
containers:

- `app`: standalone Next.js, 768 MB container limit, 512 MB Node heap
- `caddy`: HTTPS reverse proxy, 128 MB container limit

PostgreSQL stays on the existing hosted Supabase service and uploads stay on Cloudflare
R2. No local PostgreSQL, Redis, worker, or duplicate application container was added.
The `schema-tool` and `db-tool` services run only when explicitly requested.

## Changes made

- Added a multi-stage, non-root standalone Next.js Docker image.
- Added Caddy automatic HTTPS with persistent certificate storage and a `www` redirect.
- Added Compose restart policies, process/RAM/CPU limits, health checking, and only
  ports 80/443.
- Added production env examples and a startup check that rejects missing, weak,
  placeholder, localhost, and non-HTTPS configuration.
- Corrected the VPS runtime to use bounded `DATABASE_URL`, not `DIRECT_URL`.
- Added a process-local fixed-window limit: 10 login attempts per 15 minutes per IP and
  30 authenticated upload signatures per minute per IP.
- Reduced admin cookie lifetime from 30 days to 8 hours.
- Added admin login audit records and audit records for seller updates/rep assignment,
  subscription status changes, and seller password resets.
- Hid known seeded demo credentials on production login pages.
- Added timestamped PostgreSQL custom-format backup and warned restore instructions.
- Added IONOS SSH/firewall/Docker setup and safe 2 GB swap instructions.
- Replaced the generic deployment README with IONOS, Namecheap, Cloudflare, Caddy,
  backup, update, rollback, health, and troubleshooting instructions.

## Security issues fixed

- Missing login/upload rate limits
- Production-visible demo credentials
- Long-lived admin session
- Incomplete sensitive admin audit trail
- Partial production env validation
- VPS runtime bypassing the configured low-connection pooler
- Excess secret sharing with proxy/tool containers
- Missing private service topology and HTTPS proxy

The authorization review found existing seller ownership, rep assignment, and admin
guards on the relevant Server Actions. No ownership bypass was found.

## Required production environment

- `DOMAIN`
- `ACME_EMAIL`
- `NODE_ENV=production`
- `PORT=3000`
- `DATABASE_URL`
- `DIRECT_URL`
- `SESSION_SECRET` (at least 32 random characters)
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD` (at least 12 characters)
- `NEXT_PUBLIC_APP_URL` (final HTTPS URL)
- `R2_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`
- `PAYMENT_INSTRUCTIONS_AR`

There is no `CORS_ALLOWED_ORIGINS`: all browser operations are same-origin and the app
does not emit permissive cross-origin headers. There is no separate API base URL.

## Exact deployment commands

```bash
cp deployment/.env.production.example deployment/.env.production
nano deployment/.env.production
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production run --rm schema-tool
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production up -d --build
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production ps
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production logs --tail=100 app caddy
sh deployment/backup-db.sh
```

Never run `npm run db:seed` in production.

## Manual work remaining

1. Create the IONOS VPS and take a baseline snapshot.
2. Follow `deployment/server-setup.md`, including SSH hardening, UFW, Docker, and swap.
3. Point Cloudflare `A` records for `@` and `www` to the IONOS IPv4 address. Namecheap
   may delegate nameservers to Cloudflare.
4. Set Cloudflare SSL/TLS to **Full (strict)** if proxying is enabled.
5. Create `deployment/.env.production` with real secrets and hosted service URLs.
6. Restrict the R2 bucket CORS PUT origin to the final HTTPS domain.
7. Run the explicit schema tool once, deploy, test, and take the first backup.

## Verification performed

Passed:

- `npm run check`
- `npm run lint`
- `npm run prod:check` with safe synthetic production values
- negative production-check test with missing values
- `npm run build`
- `git diff --check`

Not run:

- `docker compose config`
- Docker image build/container health check
- live HTTPS, database, R2 upload, backup, or restore

Docker is not installed on the development workstation. Run the Compose commands on the
IONOS host and do not consider deployment complete until `docker compose ps` shows both
always-on services healthy and the live flow checks below pass.

## Live verification

- Open the final HTTPS URL and confirm the certificate is trusted.
- Confirm seller, rep, and admin login.
- Confirm a seller can only modify their own products/categories.
- Confirm a rep can only modify assigned sellers and cannot verify payment.
- Upload an image and a receipt; verify R2 delivery.
- Verify/reject one receipt as admin and inspect the resulting audit/commission state.
- Open a public catalog and confirm expired/inactive catalogs stay closed.
- Run `sh deployment/backup-db.sh` and verify a non-empty `.dump` file.
- Check `docker stats --no-stream`, `free -h`, and `swapon --show`.

## Remaining risks

- Prisma has no versioned migrations. `db:push` remains an explicit MVP compromise;
  back up and inspect every schema change before running it.
- The rate limiter is intentionally process-local and fits the single app container.
  Replace it with a shared limiter only if the app is scaled to multiple replicas.
- Direct-to-R2 upload signing validates declared image type/size and serves generated,
  non-executable object paths, but does not inspect file magic bytes.
- Availability and retention still depend on Supabase and R2 plans/settings.
- Restore is destructive and must be rehearsed against a separate database.

## Files changed

- `.dockerignore`
- `.env.example`
- `.gitignore`
- `DEPLOYMENT_AUDIT.md`
- `DEPLOYMENT_READY_REPORT.md`
- `Dockerfile`
- `README.md`
- `deployment/.env.production.example`
- `deployment/Caddyfile`
- `deployment/backup-db.sh`
- `deployment/docker-compose.yml`
- `deployment/restore-db.md`
- `deployment/server-setup.md`
- `next.config.ts`
- `package.json`
- `scripts/check.ts`
- `scripts/production-check.js`
- `src/app/(auth)/actions.ts`
- `src/app/admin/actions.ts`
- `src/app/api/uploads/route.ts`
- `src/components/auth-form.tsx`
- `src/lib/auth.ts`
- `src/lib/db.ts`
- `src/lib/rate-limit.ts`

## Do not do in production

- Do not expose ports 3000, 5432, 6543, or Redis.
- Do not run the demo seed.
- Do not commit `.env.production` or backups.
- Do not use wildcard R2 CORS or localhost URLs.
- Do not weaken/remove the startup checks to make a bad config boot.
- Do not run a destructive restore or schema change without a fresh backup and snapshot.
- Do not add Redis, Kubernetes, or another app replica until measured load requires it.
