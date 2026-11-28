# AquaCareShop.com — Water Purifiers E-Commerce Platform

Production-grade pnpm monorepo for **Aqua Care Hi-Tech Systems**, an e-commerce platform dedicated exclusively to residential & commercial water purifiers (RO, UV, UF, Alkaline, Copper, Under-Sink, Commercial RO plants) plus genuine replacement filters, membranes, booster pumps & spares.

## Monorepo Structure

- `apps/web` (`@aquacare/web`, port `3000`): Public storefront, Flipkart-style catalog filters, brand pages, product detail with zoom & deduplicated 24h view counter, cart, Razorpay test mode + COD checkout, and customer account.
- `apps/admin` (`@aquacare/admin`, port `3001`): Protected `ADMIN` console with KPI dashboard & Recharts analytics, product CRUD + CSV import/export, brand & category attribute builders, inventory & stock movement ledger, central pricing & price history, offers/flash sales/coupons, orders with GST PDF invoices & packing slips, CMS (banners, Instagram Reels / YouTube Shorts testimonials, pages, FAQs), reviews moderation, and admins/audit logs.
- `packages/db` (`@aquacare/db`): Prisma 7 + Neon PostgreSQL schema, auth/session crypto, offer pricing engine, and transactional stock ledger helpers.
- `packages/storage` (`@aquacare/storage`): Cloudflare R2 S3-compatible object storage client & presigned/upload helpers.
- `packages/ui` (`@aquacare/ui`): Tailwind CSS v4 + shadcn (`base-nova`) design system tokens, typography, wave/droplet SVG motifs, and shared UI primitives.

## Setup & Local Development

1. **Install dependencies**:
   ```bash
   pnpm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and fill in your Neon PostgreSQL and **Cloudflare R2** credentials (`AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION="auto"`, `S3_BUCKET_NAME`, and optional `S3_PUBLIC_URL`).

3. **Push database schema, generate Prisma client & seed demo data**:
   ```bash
   pnpm --filter @aquacare/db db:push
   pnpm --filter @aquacare/db db:generate
   pnpm --filter @aquacare/db db:seed
   ```

4. **Run both apps simultaneously**:
   ```bash
   pnpm dev
   ```
   - Public Storefront: `http://localhost:3000`
   - Admin Portal: `http://localhost:3001` (also reachable via redirect at `http://localhost:3000/admin`)

5. **Production Verification Commands**:
   ```bash
   pnpm -r typecheck
   pnpm -r lint
   pnpm build
   ```

## Demo Credentials

- **Admin**: `admin@aquacareshop.com` / `Admin@123`
- **Customer**: `priya.sharma@example.com` / `Customer@123`
