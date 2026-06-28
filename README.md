# TalabLink · رابط طلب

Multi-tenant WhatsApp catalogs with seller, sales-rep, and admin dashboards.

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

Demo accounts after seeding:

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

The available terms are a free 3-day demo and 35,000 IQD for six months. The public catalog closes automatically at expiry. Set `PAYMENT_INSTRUCTIONS_AR` to the real account instructions reps should copy; reps must not collect payments directly.

## Commands

```bash
npm run check
npm run lint
npm run build
npm run db:push
npm run db:seed
```

## Deployment

1. Push the repository to GitHub.
2. Import it into a Node-compatible host.
3. Add every variable from `.env.example`. Use a random `SESSION_SECRET` of at
   least 32 characters, a strong admin password, and the final HTTPS URL in
   `NEXT_PUBLIC_APP_URL`.
4. Run `npm run db:push && npm run db:seed` once locally against Supabase.
5. Deploy with the default `npm run build`.

For a commercial TalabLink launch, Netlify Free is the simplest no-cost Node-compatible trial. Vercel Hobby works well for demos but its terms restrict it to non-commercial personal use; use Vercel Pro for a business. Cloudflare Workers has a strong free tier and supports Next.js through OpenNext, but this project’s Prisma runtime needs an edge-compatible database adapter before Workers is a safe target.

Free tiers are appropriate for launch, not durable backups or unlimited growth. Monitor Supabase database size, R2 storage/operations, and function usage.

Before public launch, enable platform rate limits for login and `/api/uploads`,
restrict R2 CORS to the real production origin, and enable Supabase backups.
