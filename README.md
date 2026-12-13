# TalabLink · رابط طلب

A shop can put its products on one page and share the link with customers. Customers pick what they want and send the order through WhatsApp.

Sellers manage their own catalogs. Sales reps and admins have separate dashboards for onboarding shops and tracking commissions. The [rep application page](https://github.com/Nachos0/talablink-rep-application) lives in its own repo.

## Stack

Next.js App Router, TypeScript, Tailwind, shadcn/Radix, Prisma, Supabase Postgres, Cloudflare R2, Zod, and React Hook Form.

## 1. Supabase database

1. Create a free Supabase project.
2. In **Connect**, copy:
   - Transaction pooler (`:6543`) to `DATABASE_URL`; append `?pgbouncer=true&connection_limit=1`.
   - Session pooler (`:5432`) to `DIRECT_URL`.
3. Copy `.env.example` to `.env` and replace the placeholders.
4. Initialize and seed:

```bash
npm install
npm run db:push
npm run db:seed
```

`db:push` is intentional for this MVP. Add versioned Prisma migrations before multiple production environments need coordinated schema releases.

## 2. Cloudflare R2 images

1. Create an R2 **Standard** bucket.
2. Create an R2 API token with Object Read & Write permission for that bucket.
3. Add this bucket CORS policy, replacing the origins. Include the computer's
   LAN URL while testing uploads from a phone:

```json
[
  {
    "AllowedOrigins": ["http://localhost:3000", "http://192.168.1.20:3000", "https://your-domain.com"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

4. Set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_BUCKET_NAME`.

Uploads use short-lived signed URLs, accept JPG/PNG/WebP/AVIF, and are limited to 5 MB. R2 credentials never reach the browser.

## 3. Run

```bash
npm run dev
```

For testing from a phone on the same Wi-Fi, run `npm run dev:network` and open
the displayed Network URL. TalabLink automatically allows the computer's active
LAN addresses so Next.js can deliver its interactive JavaScript to the phone.
PWA installation and service workers require the deployed HTTPS URL; plain LAN
HTTP is only for interaction testing.

Development-only demo accounts after explicitly running `npm run db:seed`:

- Seller: `07701234567` / `demo1234`
- Rep: `07901234567` / `demo1234` (`TL-DEMO`)
- Admin: `ADMIN_USERNAME` / `ADMIN_PASSWORD`

## Roles and commissions

- Sellers can manage only their own store, products, and categories.
- Reps can create and edit only their assigned sellers, add products, and upload payment receipts. They cannot verify payments or pay commissions.
- Admins verify or reject receipts, control store quality and public access, edit subscriptions, and pay weekly commission batches.
- A verified referred seller creates one approved 10,000 IQD commission. Weekly payouts group all approved, unpaid commissions by rep.
- Public catalogs require manual activation, verified payment, and a current demo or subscription. Admin override bypasses payment/subscription checks but still requires manual activation.
- Reps claim prospects in `/rep/potential-clients` before messaging them. Active Instagram and Iraqi phone duplicates are blocked, stale claims expire automatically, and conversion creates the seller under the same rep.
- Rep rules, sales messages, and training live under `/rep/rules`, `/rep/messages`, and `/rep/training`. Admin manages all claims at `/admin/potential-clients`.

The available terms are a free 7-day demo and 35,000 IQD for six months. The public catalog closes automatically at expiry. Set `PAYMENT_INSTRUCTIONS_AR` to the real account instructions reps should copy; reps must not collect payments directly.

## Commands

```bash
npm run check
npm run lint
npm run build
npm run db:push
npm run db:seed
```

## Production deployment on IONOS

The production shape is intentionally small: one Next.js app container, Caddy, hosted
Supabase PostgreSQL, and Cloudflare R2. Redis and a local database container are not
used. See `deployment/server-setup.md` for the complete Ubuntu, SSH, firewall, Docker,
and 2 GB swap setup.

### Requirements

- IONOS Ubuntu VPS: 2 vCPU, 2 GB RAM, 90 GB NVMe
- Docker Engine with the Compose plugin
- Hosted PostgreSQL URLs for `DATABASE_URL` (pooled runtime) and `DIRECT_URL` (schema/backup)
- Cloudflare R2 bucket and credentials
- Domain pointing to the VPS

Copy `deployment/.env.production.example` to `deployment/.env.production` and replace
every placeholder. `SESSION_SECRET` must be random and at least 32 characters; the
admin password must be at least 12 characters. Generate a secret with:

```bash
openssl rand -base64 48
```

The app is same-origin and deliberately sends no CORS allow headers, so there is no
`CORS_ALLOWED_ORIGINS` or separate `API_BASE_URL`.

### DNS and HTTPS

Namecheap can remain the registrar while Cloudflare manages DNS:

1. Add the domain to Cloudflare and replace the Namecheap nameservers with Cloudflare's.
2. Create `A` records for `@` and `www` pointing to the IONOS VPS IPv4 address.
3. Set `DOMAIN` and `NEXT_PUBLIC_APP_URL=https://YOUR_DOMAIN` in the production env.
4. If Cloudflare proxying is enabled, use SSL/TLS mode **Full (strict)**.

Caddy obtains and renews free public certificates automatically. Do not buy or upload a
paid SSL certificate. Ports 80 and 443 must reach Caddy.

### First deployment

```bash
cp deployment/.env.production.example deployment/.env.production
nano deployment/.env.production
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production run --rm schema-tool
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production up -d --build
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production ps
```

`schema-tool` is an explicit one-shot container. It never resets or seeds data. Do not
run `npm run db:seed` in production because it creates known demo accounts.

### Updates and rollback

Take a database backup and IONOS snapshot before schema or major application changes:

```bash
sh deployment/backup-db.sh
git pull --ff-only
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production build app
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production run --rm schema-tool
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production up -d
```

For application-only rollback, check out the last known-good Git tag/commit and rebuild.
Database rollback is separate; follow `deployment/restore-db.md` only after reviewing its
destructive restore warning.

There are no versioned Prisma migrations yet. `db:push` is retained for this MVP, so
always back up first and inspect schema changes before running `schema-tool`.

### Health, logs, and troubleshooting

```bash
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production ps
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production logs --tail=200 app caddy
curl -I https://YOUR_DOMAIN
free -h
docker stats --no-stream
```

The app health check runs every 30 seconds. Only ports 80/443 are published; the app,
database, and one-shot tools have no public ports.

- Certificate failure: verify DNS reaches the VPS and ports 80/443 are open.
- App restart loop: run the logs command; startup prints every missing/placeholder env name.
- Database failure: verify both PostgreSQL URLs and Supabase network availability.
- Upload failure: verify R2 credentials and restrict the R2 bucket CORS PUT origin to the
  final HTTPS domain.
- Out of memory while building: verify the documented 2 GB swap is active with
  `swapon --show`.
