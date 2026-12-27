# Architecture

A modular monolith on Next.js 16 (App Router). Pages and server actions are thin: they authenticate, validate input with Zod and call the business modules in `src/server`, which are the only code that changes orders, stock or payments.

```
src/
  app/(store)/        storefront pages + server actions (cart, checkout, account, auth, wishlist)
  app/admin/          admin pages + actions — every page and action calls requireAdmin()
  app/api/payments/   provider webhooks
  app/media/          serves uploaded images from UPLOAD_DIR
  server/             business logic
    pricing.ts          discounts, delivery fees, totals (pure)
    accounting.ts       hybrid inventory line accounting (pure)
    publication.ts      "can this product be published?" (pure)
    orders/state-machine.ts   allowed status changes and who may make them (pure)
    orders/service.ts   placeOrder, transitions, payment confirmation, unpaid-order expiry
    inventory.ts        atomic reserve / release / commit / adjust with movement log
    catalog.ts          public catalogue queries (explicit customer-safe selects)
    cart.ts             cart lookup, merge, server-verified summary
    payments/           provider interface, mock provider, Chapa/ArifPay placeholders
    customer-orders.ts  customer-safe order view + access rules
    admin/              admin reports, form helpers
  lib/                auth (sessions, scrypt), validation, phone, money/date formatting
  config/brand.ts     the single place for brand identity
  components/         ui primitives, store components, admin components
prisma/               schema, migrations (incl. CHECK constraints), seed
tests/                unit, integration (real Postgres), e2e (Playwright)
```

## Key rules and where they are enforced

| Rule | Enforcement |
| --- | --- |
| Prices and stock are never taken from the browser | The cart stores only variant ids and quantities. `getCartSummary` and `placeOrder` read prices, stock, discounts and fees from the database. |
| No overselling | `reserveStock` runs `UPDATE … SET reserved = reserved + n WHERE stock - reserved >= n` inside the order transaction. Database CHECK constraints (`reserved <= stock`, both ≥ 0) are a final guard. Tested with 8 concurrent checkouts for 3 units. |
| No duplicate orders | Each checkout form carries a random idempotency key, which is unique in the database. A repeated submission returns the existing order. |
| Discount usage limits | Claimed atomically: `UPDATE … SET usedCount = usedCount + 1 WHERE usedCount < maxUses`. |
| Order status integrity | `state-machine.ts` lists every allowed change and which actor (admin, system or customer) may make it. `applyTransition` locks the order row (`SELECT … FOR UPDATE`), checks the rule, applies the stock and payment side effects and writes history. |
| Paid only after verification | Only the `system` actor can set PAID, and only inside `confirmPayment`, which asks the provider. The return URL and webhooks both call `confirmPayment`, and a webhook body is never trusted on its own. |
| Supplier data stays private | Storefront queries use explicit `select`s without source or supplier fields. The customer order view (`customer-orders.ts`) selects only display fields. An e2e test checks that product pages contain no supplier names. |
| Private orders | An order is visible to its signed-in owner or to whoever holds the unguessable access token (guest link, httpOnly cookie). The user id comes from the session, never from the request. |
| Admin only | `requireAdmin()` in every admin page and action. Non-admins get a 404. |

## Stock lifecycle

`stockQuantity` is the number of units on hand, and `reservedQuantity` is the number held for placed orders that have not been dispatched. Available = stock − reserved.

- Place order → reserve.
- Cancel before dispatch → release.
- Dispatch (SHIPPED) → stock and reserved both drop: the units are sold.
- Return received → optional restock, either per returned item or for the whole order.
- Admin receive / count / damage → adjust. Stock can never drop below the reserved amount.

Every change writes an `InventoryMovement` row.

## Accounting (hybrid inventory)

Each `OrderItem` stores a frozen snapshot: source, supplier, agreement type, commission, unit cost, partner payout and business revenue.

- **Own label and wholesale:** the business keeps the whole line as revenue.
- **Consignment and commission:** the business keeps the commission, and the rest is owed to the partner.
- **Discounts:** absorbed by the business. They do not reduce partner payouts.

The dashboard counts orders that are paid or confirmed and not cancelled, returned or refunded. Changing an agreement affects future orders only.

## Sessions and security

- **Sessions:** a 32-byte random token in an httpOnly, SameSite=Lax cookie (Secure in production). Only its SHA-256 hash is stored.
- **Passwords:** scrypt, with timing-safe comparison. Failed logins are limited to 8 per 15 minutes per identifier.
- **Passwords changed:** all sessions are revoked.
- **Redirects:** login redirects (`next`) accept only same-site paths.
- **Uploads:** checked by magic bytes, capped at 8 MB, given random names and served with `nosniff`. The media route rejects path traversal.
- **Security headers:** `next.config.ts` sets nosniff, frame denial, referrer policy and a permissions policy.

## Known limitations / next steps

- `expireUnpaidOrders` runs when the admin dashboard loads. In production, call it from a scheduled job (cron hitting a protected route, or a worker).
- There are no email or SMS notifications yet. Customers see order status in their account or through the order link.
- Search uses simple `contains` matching. Add PostgreSQL full-text search when the catalogue grows.
- The order-level "Returned → restock" puts back every item on the order. Partial returns should be restocked per item from the return request instead.
- Images are served as uploaded. Add resizing (for example sharp, or an image CDN) before the catalogue grows.
