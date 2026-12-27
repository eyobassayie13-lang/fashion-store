# Demo mode

The store can run as a **presentation demo** for prospective customers, suppliers and merchant partners, using a fictional catalogue, without risk to real trading data.

## Turning it on and off

```bash
DEMO_MODE="true"    # presentation demo
DEMO_MODE="false"   # real trading (default)
```

The setting is read on the server at request time, so changing it needs a restart but no rebuild. All behaviour lives in [`src/config/demo.ts`](../src/config/demo.ts) (`isDemoMode()`, `DEMO_COPY`) and two database flags:
- `Product.isSample` marks a concept product.
- `Order.isDemo` marks a sandbox order.

## What changes in demo mode

| Area | With `DEMO_MODE=true` | With `DEMO_MODE=false` |
|---|---|---|
| Concept products (`isSample`) | Visible and can be added to the bag | Hidden everywhere; checkout refuses them even if already in a bag |
| New orders | Stamped `isDemo = true` (sandbox) | `isDemo = false` |
| Reports, dashboard, supplier statements and payouts | Count **only** sandbox orders | Count **only** real orders; sandbox orders never appear |
| Payment | Real providers (Chapa, ArifPay) refused; "Pay on delivery" is labelled **Sandbox order**; the mock provider still needs its own flags | Normal rules |
| Notices | Banner on every storefront page, "Concept piece" label and note on products, sandbox checkout heading and note, sandbox note on orders, notice in the admin | None |
| Stock urgency | "Only N left" messages hidden, because demo stock is fictional | Shown |
| Search engines | `robots.txt` disallows everything; pages are `noindex`; sitemap is empty; concept products have no `Offer` data | Normal |
| `/demo` page | Explains the demonstration and credits photographers | 404 |

Business logic is unchanged in demo mode. Pricing, stock reservation, discounts, delivery fees, the order state machine and per-line hybrid accounting all run exactly as they would for real orders, so the admin can demonstrate the full workflow.

## The catalogue

`prisma/demo-catalogue.ts` defines 44 fictional products across women, men and accessories, 4 collections, 3 fictional partners (consignment 30%, commission 25%, wholesale) and 6 "complete the look" outfits. `pnpm db:seed` loads them, flagged `isSample`. It is idempotent: it creates missing products and never overwrites edited ones. It also archives the earlier development placeholder products instead of deleting them, so past orders still resolve.

Images and licences: [ASSETS.md](ASSETS.md).

## Tested by

- `tests/integration/demo-mode.test.ts`:
  - concept products are hidden and unorderable with demo mode off;
  - orders are stamped as sandbox;
  - pay-on-delivery is relabelled and real providers are off;
  - sandbox and real orders stay separate in sales, revenue and payouts, in both modes.
- `tests/unit/demo-catalogue.test.ts`:
  - 20–30 unique products;
  - every image exists and is in the licence manifest;
  - no real brand names;
  - outfits link only existing products.
- `tests/e2e/demo.spec.ts`:
  - banner, concept labelling and the `/demo` page;
  - `noindex` and `robots.txt`;
  - the accessories department;
  - the sandbox checkout and the order notice.
