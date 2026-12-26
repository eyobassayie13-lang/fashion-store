# Fashion store MVP

A single-brand fashion e-commerce site for Addis Ababa: one storefront for customers and one admin area for the team. Products come from the brand's own label and from partner suppliers (consignment, commission or wholesale), but customers only ever see one brand.

> The brand name, logo, imagery, delivery fees, demo products, demo suppliers and policy texts are **placeholders**. See [Before launch](#before-launch).
>
> **Demo mode:** set `DEMO_MODE="true"` to present the store with a fictional, clearly labelled concept catalogue (24 products, licensed photography) and sandbox-only checkout. Demo activity never counts as real sales. See [docs/DEMO_MODE.md](docs/DEMO_MODE.md) and [docs/ASSETS.md](docs/ASSETS.md).

## Stack

Next.js 16 (App Router, server actions) · TypeScript (strict) · Tailwind CSS 4 · PostgreSQL 16 · Prisma 7 · Zod · Vitest · Playwright. Modular monolith: business rules live in `src/server`, pages in `src/app`.

## Getting started

Requirements: Node 20+, pnpm, Docker.

```bash
cp .env.example .env         # then edit values (never commit .env)
pnpm install                 # also generates the Prisma client
pnpm db:up                   # Postgres 16 in Docker on port 5434
pnpm db:migrate              # create tables
pnpm db:seed                 # admin account + SAMPLE catalogue
pnpm dev                     # http://localhost:3000
```

Sign in at `/login` with `ADMIN_PHONE` / `ADMIN_PASSWORD` from `.env` to reach `/admin`.

| Command | What it does |
| --- | --- |
| `pnpm dev` / `pnpm build` / `pnpm start` | Develop / production build / serve the build |
| `pnpm lint` · `pnpm typecheck` | ESLint · TypeScript |
| `pnpm test` | Unit tests + database integration tests (uses `fashion_store_test`, never your dev data) |
| `pnpm test:e2e:prepare` then `pnpm test:e2e` | Browser tests on desktop and mobile against a production build and `fashion_store_e2e` |
| `pnpm db:seed` | Idempotent seed (sample data) |
| `pnpm placeholders` | Regenerate the placeholder illustrations in `public/placeholders` |

Integration tests need the database container running and `fashion_store_test` created and migrated once:

```bash
docker exec fashion_store_db psql -U fashion -d fashion_store -c "CREATE DATABASE fashion_store_test"
DATABASE_URL="postgresql://fashion:fashion_dev_password@localhost:5434/fashion_store_test?schema=public" pnpm prisma migrate deploy
```

## What is included

**Storefront.** Editorial homepage driven by real data (new arrivals, featured collections, statement pieces, a styled outfit, most wanted). Listings for Women, Men, New in, Shop all, categories, collections and search, with filters for category, size, colour, price and stock, plus sorting and pagination; the filters run on the server. The product page has a gallery, colour and size selection per variant (sold-out sizes cannot be chosen), a size guide that shows real garment measurements or says honestly that the item has not been measured, material, care, fit, delivery and exchange information, "Complete the look", related products and verified-purchase reviews. Also included: bag, one-page checkout, guest and account orders, wishlist, addresses, returns and exchanges, and the information pages.

**Admin.** Dashboard with sales by source (own label, consignment/commission, wholesale), partner payouts, commissions and business revenue. Also: products (images, variants, stock, measurements, collections, outfits, publish checks), inventory with history, orders (status workflow, courier and tracking, notes, refunds), returns, categories, collections, suppliers and agreements, discount codes, delivery zones, review moderation, pages and settings.

Read more: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/PAYMENTS.md](docs/PAYMENTS.md) · [docs/DESIGN.md](docs/DESIGN.md)

## Before launch

- [ ] Brand: set `NEXT_PUBLIC_BRAND_NAME`, add a logo (`brand.logoUrl` in `src/config/brand.ts`), contact details and social links.
- [ ] Set `DEMO_MODE="false"`. Concept products then disappear automatically, and demo orders stay out of all reports.
- [ ] Replace the demo campaign and product photography in `public/demo/` (paths in `src/config/brand.ts` and `prisma/demo-catalogue.ts`) with the brand's own photography. The demo images are licensed stock photography and show identifiable people; see [docs/ASSETS.md](docs/ASSETS.md).
- [ ] Remove the sample products and the sample suppliers (they are named "Sample …"). Add the real catalogue with real photos and garment measurements.
- [ ] Set the real delivery fees and estimates (Admin → Delivery zones). The seeded values are placeholders.
- [ ] Rewrite every page in Admin → Pages. The seeded texts are placeholders and are **not legal advice**; have the privacy policy and terms reviewed.
- [ ] Set `PAYMENTS_MOCK_ENABLED=false`. Configure a real payment provider only after following [docs/PAYMENTS.md](docs/PAYMENTS.md).
- [ ] Use a strong `ADMIN_PASSWORD`, run over HTTPS (session cookies are `Secure` in production), back up the database and `UPLOAD_DIR`.
- [ ] Set `CRON_SECRET` and schedule `POST /api/cron/expire-orders` with `Authorization: Bearer $CRON_SECRET` every 5–10 minutes. It cancels unpaid online orders and releases their stock. It also runs whenever the admin dashboard loads, which is not enough on its own.
- [ ] Set `NEXT_PUBLIC_SITE_URL` to the real domain **before building** (it is inlined at build time; it drives canonical URLs, `sitemap.xml` and `robots.txt`).
- [ ] Run behind a reverse proxy that sets `X-Forwarded-For`, and set `TRUST_PROXY=true` so the per-IP limits on checkout and sign-up apply.
- [ ] Read [FINAL_AUDIT_REPORT.md](FINAL_AUDIT_REPORT.md) (remaining risks) and [MVP_STATUS.md](MVP_STATUS.md).
