# TalabLink deployment audit

Audit date: 2026-06-29  
Target: IONOS Ubuntu VPS, 2 vCPU, 2 GB RAM, 90 GB NVMe

## Detected stack

- Next.js 16.2 App Router with React 19 and TypeScript
- Server Components, Server Actions, and Next.js route handlers; there is no separate API process
- npm with `package-lock.json`
- Prisma 6 with PostgreSQL; current examples target hosted Supabase Postgres
- Signed, HTTP-only cookies authenticated with HMAC-SHA256 and a required production `SESSION_SECRET`
- bcrypt password hashes for sellers and representatives; environment credentials for the single admin
- Cloudflare R2 for catalog and receipt images
- Zod validation, Tailwind CSS, and Radix UI

## App entry points

- Production build: `npm run build`
- Production server: `npm start`
- Next.js application: `src/app`
- Authentication: `src/app/(auth)/actions.ts` and `src/lib/auth.ts`
- Database: `src/lib/db.ts` and `prisma/schema.prisma`
- Upload signing/media proxy: `src/app/api/uploads/route.ts` and `src/app/api/media/[...key]/route.ts`
- Schema initialization: `npm run db:push`
- Demo data only: `npm run db:seed`

## Required environment variables

- `NODE_ENV`
- `PORT`
- `DATABASE_URL`
- `DIRECT_URL`
- `SESSION_SECRET`
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD`
- `NEXT_PUBLIC_APP_URL`
- `R2_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`
- `PAYMENT_INSTRUCTIONS_AR`
- `DOMAIN` for Caddy/Compose
- `ACME_EMAIL` for Caddy certificate notices

`CORS_ALLOWED_ORIGINS` and `API_BASE_URL` are not required: this is one same-origin
Next.js application and it deliberately emits no permissive CORS headers.

## Missing or incomplete environment configuration

- The existing `.env.example` uses a localhost public URL and weak-looking admin placeholders.
- There is no Docker production environment example.
- Validation is currently spread across helpers and does not run before the server starts.
- `R2_PUBLIC_URL` appears in the local environment but is unused.

## Security findings

Already sound:

- Seller mutations scope records by the authenticated seller ID.
- Rep mutations verify `repId` ownership before accessing sellers, products, receipts, or leads.
- Admin actions call `requireAdmin`.
- Cookies are HTTP-only, `SameSite=Lax`, and secure in production.
- Production session secrets shorter than 32 characters are rejected.
- Important input uses Zod; prices and commissions cannot be negative.
- Upload signing requires authentication, limits declared size to 5 MB, accepts only image
  MIME types, generates server-side UUID names, expires after 60 seconds, and serves objects
  through a non-executable route with `nosniff`.
- Security headers and production HSTS already exist in `next.config.ts`.
- Sensitive payment and commission changes already write `AuditLog` rows.
- No database or object-storage credentials are sent to the browser.

Needs work:

- Login and upload signing have no application rate limit.
- Admin login attempts are not audited.
- Production startup does not validate all required variables and known placeholder values.
- The current VPS database helper prefers `DIRECT_URL`; the runtime should use the bounded
  pooler URL in `DATABASE_URL` to avoid excess PostgreSQL connections.
- Demo seed credentials are intentionally present in `prisma/seed.ts`; the seed command must
  never be part of production startup or deployment.
- Login pages expose demo credentials unless the existing helper text is hidden in production.

## Production blockers

- No Dockerfile, Compose file, reverse proxy, HTTPS configuration, backup process, or server guide.
- No versioned Prisma migrations exist. The MVP uses `prisma db push`; production schema changes
  therefore require a backup, review, and explicit manual command.
- No low-memory limits or swap guidance exists for the 2 GB VPS.
- The README deployment section targets generic platforms instead of the VPS.

## Deployment plan

1. Build one standalone Next.js app image with a 512 MB Node heap.
2. Run only the app and Caddy continuously.
3. Keep the existing hosted PostgreSQL database and R2 storage; do not run PostgreSQL or Redis
   on the 2 GB VPS.
4. Add one-shot Compose tools for Prisma schema commands and PostgreSQL backups; these do not
   run during normal `docker compose up`.
5. Add Caddy automatic HTTPS, persistent certificate volumes, app health checks, container
   limits, and only public ports 80/443.
6. Add a 2 GB host swap file and a small firewall/SSH hardening guide.
7. Add minimal in-process rate limiting suitable for the single app container.
8. Add fail-fast production checks and run check, lint, build, and Compose validation.

## Files planned for change

- `.env.example`
- `.gitignore`
- `package.json`
- `next.config.ts`
- `src/lib/db.ts`
- `src/lib/rate-limit.ts`
- `src/app/(auth)/actions.ts`
- `src/app/api/uploads/route.ts`
- `src/components/auth-form.tsx`
- `scripts/check.ts`
- `scripts/production-check.js`
- `Dockerfile`
- `.dockerignore`
- `deployment/docker-compose.yml`
- `deployment/Caddyfile`
- `deployment/.env.production.example`
- `deployment/backup-db.sh`
- `deployment/restore-db.md`
- `deployment/server-setup.md`
- `README.md`
- `DEPLOYMENT_READY_REPORT.md`

## Files not planned for change

- UI components, dashboards, styling, and public catalog design
- Prisma data models and business rules
- Rep assignment, receipt verification, commission, payout, and subscription flows
- `prisma/seed.ts` (kept as an explicit local demo tool and excluded from production commands)
- `supabase-schema.sql`
- R2 storage architecture
