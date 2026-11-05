# Final MVP engineering audit

_Date: 16 December 2026. Scope: the whole repository at its current state (uncommitted on top of the initial scaffold). Method: reading the code, running every automated check, adding tests for each risk area, driving the production build in a real browser (desktop 1440×900 and Pixel 7 mobile), and reviewing screenshots._

**Bottom line**

- **Internal testing:** safe now.
- **Controlled customer beta, pay on delivery only:** safe once the operational steps in section 9 are done, mainly replacing placeholder content.
- **Public launch with real online payments:** not ready. No real payment provider exists in the code yet, and section 10 lists the remaining work.

Nothing in this report means "production-ready". The application has not run under real traffic, a real payment provider, or a penetration test.

---

## 1. Confirmed features

Each feature was confirmed by an automated test (unit or integration: **U/I**; end-to-end in a browser: **E2E**) or by direct inspection in the running production build (**R**).

| Area | Confirmed behaviour | How |
|---|---|---|
| Home | Brand promise, real catalogue sections, sections hidden when empty | E2E |
| Listings | Women/Men/New/Collections/Search; filters change results; removable filter chips; pagination; empty states | E2E |
| Product page | Colour and size choice; sold-out sizes disabled; size required before adding; real measurements, or an honest "not yet measured" message; supplier never shown | E2E |
| Bag | Prices and stock read from the database; quantity capped at available stock; discount codes validated on the server | U/I |
| Guest checkout, pay on delivery | Order placed; confirmation shown; bag cleared | E2E |
| Online payment (mock) | Order stays unpaid until the server verifies with the provider; returning to the success URL does **not** mark it paid | E2E + U/I |
| Failed payment | Customer can retry; stock stays reserved until expiry or cancellation | E2E + U/I |
| Guest order access | Needs the order's secret token (link or httpOnly cookie); a wrong token returns a real HTTP 404 | E2E + U/I |
| Accounts | Register, sign in, order history; customers cannot reach admin | E2E |
| Admin | Sign in, dashboard, confirm an order; signed-out visitors are sent to sign in | E2E |
| Admin authorization | Every admin page and every exported admin server action calls `requireAdmin` (checked mechanically over all files) | R |
| Hybrid inventory | Own-label, consignment, commission and wholesale lines are each accounted correctly (see section 5) | U/I |
| Responsive layout | No horizontal page overflow on 6 key pages; mobile menu drawer, filter sheet, sticky add-to-bag; desktop mega menu and filter sidebar | E2E |
| SEO | Page metadata, product JSON-LD (escaped), `sitemap.xml` (only products that are on sale) and `robots.txt` (private paths disallowed) | R |

## 2. Tests actually run, and their results

All runs below happened in this session on 16 Dec 2026, against PostgreSQL 16 in Docker and the system Chromium 155.

| Check | Command | Result |
|---|---|---|
| Lint | `pnpm lint` | **Clean**: 0 errors, 0 warnings |
| Type check | `next typegen && tsc --noEmit` | **Clean** |
| Unit tests | `pnpm test` (Vitest) | Included below |
| Integration tests (real database `fashion_store_test`) | `pnpm test` | **70 / 70 passed** across 8 files, run twice in a row with the same result. After the D17 fix: **82 / 82** across 9 files |
| End-to-end, desktop + mobile, against the **production build** | `pnpm test:e2e` | **30 passed, 0 failed, 2 skipped** |
| Production build | `pnpm build` | **Succeeds**, 0 warnings |

**About the 2 skipped e2e tests.** Neither is disabled.
- "mobile: menu drawer…" is mobile-only, so it skips in the desktop project.
- "desktop: mega menu…" is desktop-only, so it skips in the mobile project.

Both ran and passed in their own viewport.

**Test files**
- **Unit:** `pricing`, `accounting`, `state-machine`, `publication`, `locale`.
- **Integration:**
  - `orders.test.ts`: concurrency, idempotency, discounts, cancellation, dispatch, COD, mock payments.
  - `hybrid-audit.test.ts`: worked financial examples and this audit's fixes.
  - `webhook.test.ts`: signature, duplicate callbacks, untrusted body.
- **E2E:** `shopping`, `account-admin`, `layout`.

**What was not run**
- **Load or performance testing:** no tooling or target environment.
- **Automated accessibility scan:** axe is not installed. Accessibility was checked by hand and through role-based selectors in the e2e tests, which fail if headings, labels or roles are missing.
- **Tests against Chapa or ArifPay:** they are not implemented (section 7).
- **Real Safari or iOS:** only Chromium, with mobile emulation.

**Known test noise.** Integration runs print a Node `DeprecationWarning` ("client.query() while already executing"). It comes from inside Prisma's `pg` adapter, not from this code, and does not affect results.

## 3. Critical and significant defects found

Severity reflects the risk for a real shop.

| # | Severity | Defect | Effect |
|---|---|---|---|
| D1 | **High** | Partner products stayed visible and **purchasable after their agreement expired** or their supplier was deactivated. The check ran only at publish time. | Selling stock the business no longer has the right to sell |
| D2 | **High** | Marking a whole order RETURNED with "restock" **added stock again for items already restocked** through individual return requests | Inflated stock, then overselling |
| D3 | **High** | Unlimited unconfirmed pay-on-delivery orders could **reserve all stock** (stock hoarding, abusive or accidental) | Real customers see items sold out |
| D4 | **High** | A store-wide `loading.tsx` made `notFound()` return **HTTP 200** (a "soft 404") for missing products and invalid order links | Bad SEO; wrong status for an invalid order token (no data leaked) |
| D5 | Medium | **No server-side guard** if prices changed between the checkout page loading and the order being placed. The server always used the correct database price, but the customer could be charged a total different from the one displayed | Customer trust and dispute risk |
| D6 | Medium | **No rate limiting** on registration or checkout (login was already limited) | Spam accounts and orders |
| D7 | Medium | Admin sessions lasted **30 days** | Longer window for a stolen admin cookie |
| D8 | Medium | Unpaid online orders were only expired when someone opened the admin dashboard. **There was no scheduled trigger** | Stock held indefinitely by abandoned payments |
| D9 | Medium | The dashboard **did not subtract partial refunds**, did not show recorded delivery costs, and had **no contribution margin** | Overstated profitability |
| D10 | Medium | The checkout failure log printed the whole error object. Database errors can contain the **customer's name, phone and address** | Personal data in server logs |
| D11 | Low | Mock webhook signature compared with `!==` (not constant-time) | Timing side channel; development provider only |
| D12 | Low | A double-submitted review produced a server error instead of a message | Poor UX |
| D13 | Low | **No `sitemap.xml` or `robots.txt`**, although SEO was a requirement | Weaker indexing; private paths not disallowed |
| D14 | Low (UX) | Mobile header: the wordmark collided with the search icon on 412px screens | Visual defect |
| D15 | Low (UX) | Mobile "Complete the look" rows overran the page gutter | Visual defect |
| D16 | Low (a11y) | Empty states (for example "Your bag is empty") were styled text, not headings | Screen-reader navigation |
| D17 | Low | Found after the audit, while preparing the pull requests. The post-sign-in redirect check blocked `//evil.com` but **not `/\evil.com`** or paths with tabs or newlines, which browsers treat as off-site | A crafted sign-in link could send a customer to another site after login (open redirect) |
| T1 | Test infra | The integration test reset (`TRUNCATE` of ~35 tables) exceeded the 10 s hook timeout on this disk, causing 5–6 order-dependent failures | Flaky suite |
| T2 | Test bugs | 3 e2e selectors were wrong: an unencoded redirect URL, the hidden size-guide text matched, an ambiguous link name | False failures |

No defect was found in:
- atomic stock reservation (8 concurrent buyers for 3 units: exactly 3 orders succeed);
- idempotent order creation;
- the discount usage race;
- the order state machine;
- payment verification;
- session handling;
- guest order access;
- server-side pricing.

## 4. Defects fixed

| # | Fix | Where | Proven by |
|---|---|---|---|
| D1 | One shared "on sale" rule: published **and** (own-label **or** supplier active **and** agreement active and within its dates). Applied to every storefront query, to adding to the bag, to the bag summary and to checkout. | `src/server/visibility.ts` (`onSale`, `isSellable`), `src/server/catalog.ts`, `src/server/cart.ts`, `src/server/orders/service.ts`, `actions/cart.ts`, `actions/wishlist.ts`, home and collections pages | `hybrid-audit`: expired agreement hidden and checkout refused; deactivated supplier hidden |
| D2 | A whole-order restock now restocks only units not already returned to stock for that order | `transitionOrder` in `src/server/orders/service.ts` | `hybrid-audit`: "does not restock twice" (stock 8 → 10, not 11) |
| D3 | At most **3 unconfirmed orders per phone number** | `placeOrder` (`MAX_OPEN_ORDERS_PER_PHONE`) | `hybrid-audit`: 4th order refused |
| D4 | Global `loading.tsx` removed; loading skeletons kept only on listing routes that never return 404 | `src/app/(store)/{shop,new,search}/loading.tsx`, `components/store/listing-skeleton.tsx` | E2E: bad order token returns status 404 |
| D5 | The checkout form sends the subtotal the customer saw. The server compares it with its own price and, on a mismatch, refuses and asks the customer to review. It is never used for pricing | `checkout-form.tsx`, `validation.ts`, `placeOrder` | `hybrid-audit`: price change rejected, nothing reserved, retry succeeds |
| D6 | Per-IP limits: 20 checkouts per hour, 10 sign-ups per hour. They are active only with `TRUST_PROXY=true`, because without a trusted proxy the client IP header can be forged | `src/server/rate-limit.ts`, `actions/checkout.ts`, `actions/auth.ts` | Code review. **Not covered by an automated test** |
| D7 | Admin sessions now expire after 12 hours; customers keep 30 days | `src/lib/auth/session.ts` | Code review |
| D8 | `POST /api/cron/expire-orders`, protected by `CRON_SECRET` (constant-time compare). Returns 404 when no secret is set | `src/app/api/cron/expire-orders/route.ts` | Typecheck and build. Expiry logic covered by existing tests. **Endpoint not tested end-to-end** |
| D9 | Report adds partial refunds, recorded delivery cost, recorded cost of goods, contribution margin, and a count of own-label or wholesale lines with no cost recorded (the margin is flagged as overstated when that count is above zero) | `src/server/admin/reports.ts`, `src/app/admin/page.tsx` | `hybrid-audit`: figures match the hand calculation in section 5 |
| D10 | Logs only the error name and code | `actions/checkout.ts` | Code review |
| D11 | `timingSafeEqual` | `src/server/payments/mock.ts` | `webhook.test.ts` (bad signature → 401) |
| D12 | Unique-constraint violation shows "You have already reviewed this product." | `actions/account.ts` | Code review |
| D13 | `sitemap.xml` built per request from products on sale, active collections and content pages. `robots.txt` disallows admin, account, cart, checkout, orders, payments, API and search | `src/app/sitemap.ts`, `src/app/robots.ts` | Fetched from the production build: 33 URLs, no private paths |
| D14 | Wordmark scales down below 400px; header columns get a gap | `components/store/wordmark.tsx`, `header.tsx` | Screenshot of the production build |
| D15 | `min-w-0` on the text column and `grid-cols-1` on the list | `outfit-item.tsx`, `products/[slug]/page.tsx` | Screenshot: button now ends at the gutter |
| D16 | `EmptyState` renders a real heading (h1 when it is the whole page) | `components/ui/misc.tsx`, `cart/page.tsx` | E2E finds the heading by role |
| D17 | One shared `safeRedirectPath` helper rejects `//`, backslashes and whitespace; used by the sign-in and registration actions and pages and by the wishlist redirect | `src/lib/safe-redirect.ts`, `actions/auth.ts`, `actions/wishlist.ts`, `login/page.tsx`, `register/page.tsx` | `tests/unit/safe-redirect.test.ts` (12 cases) |
| T1 | Reset now uses `DELETE` with foreign-key triggers suspended for that transaction only; hook timeout raised to 30 s | `tests/integration/helpers.ts`, `vitest.config.mts` | Two full green runs |
| T2 | Selectors corrected. No assertion was weakened | `tests/e2e/*.spec.ts` | E2E green |

Also added: `webhook.test.ts`, covering a bad signature, an untrusted "success" body, a duplicate callback, a second event after payment, and an unknown provider.

## 5. Financial logic: verified with real numbers

All money is stored as integer santim (1 birr = 100 santim). Prices, discounts, delivery and accounting are computed only on the server. The browser sends item IDs and quantities, and the subtotal it displayed for comparison only (D5).

Test basket (`tests/integration/hybrid-audit.test.ts`):

| Line | Qty × price | Line total | Business revenue | Supplier payout | Recorded cost |
|---|---|---|---|---|---|
| Own-label shirt (unit cost 400) | 2 × 1,000 | 2,000 | 2,000 | 0 | 800 |
| Consignment dress, supplier A, 30% commission | 1 × 2,000 | 2,000 | 600 (commission) | 1,400 | n/a |
| Wholesale blazer, supplier B, bought at 900 | 1 × 1,500 | 1,500 | 1,500 | 0 | 900 |
| **Totals (birr)** | | **5,500** | **4,100** | **1,400** | **1,700** |

How the order and the dashboard compute from this basket:

1. **Order totals**
   - Subtotal: 5,500.
   - Discount code TEN (10%): −550.
   - Delivery: +150, because the discounted subtotal of 4,950 is below the 5,000 free-delivery threshold.
   - **Customer pays 5,100.**
2. **Business revenue after discount.** The discount comes out of the business's share; the supplier's payout is not reduced. 4,100 − 550 = **3,550**.
3. **Contribution margin**
   - Business revenue: 3,550.
   - Cost of goods: −1,700.
   - Delivery fee charged: +150.
   - Recorded delivery cost: −100.
   - **Margin: 1,900.**
4. **After a 200 partial refund**, the margin is **1,700**.
5. **After the order is cancelled**, it drops out of sales entirely.

**Each agreement type is accounted differently:**
- **Commission or consignment:** only the commission is revenue; the rest is owed to the supplier.
- **Wholesale:** the full price is revenue, and the purchase price is cost.
- **Own-label:** the full price is revenue, and the unit cost is cost.

Different suppliers keep different rates. Agreement rates and terms are **copied onto each order line at the moment of sale**. In the test, changing the agreement to 45% and renaming and repricing the product afterwards left the historical line unchanged: 30%, 600 revenue, 1,400 payout.

**No supplier data leaks to customers.** The customer order view was serialised and checked for supplier name, "supplier", "commission", payout, cost, agreement type, source and business revenue. None appear. A wrong token or another user's ID returns nothing.

**Known limits of the financial model** (documented, not defects):
- A partial refund reduces the margin. It does **not** automatically reduce a partner supplier's payout. Allocating a refund between the business and the supplier is a manual decision today.
- Lines with no recorded cost count as zero cost. The dashboard shows how many such lines exist and labels the margin "overstated".
- Payment-provider fees are not modelled, because no real provider exists yet.

## 6. Inventory and order integrity (verified)

| Scenario | Result | Evidence |
|---|---|---|
| Two or more buyers for the last units | Atomic conditional `UPDATE … WHERE stock − reserved ≥ n`, plus database CHECK constraints. 8 parallel checkouts for 3 units produce exactly 3 orders | integration test |
| Duplicate submission (double click, retry) | Idempotency key gives one order | integration test |
| Discount code with one use left, claimed in parallel | Only one order gets it | integration test |
| Cancellation | Reserved stock released | integration test |
| Dispatch | Reservation turned into a stock deduction | integration test |
| Failed payment | Order remains retryable; nothing marked paid | integration + E2E |
| Duplicate payment callback | Deduplicated on the unique event key; `PAID` recorded once in the history | `webhook.test.ts` |
| Callback body claims "success" but the provider has not confirmed | Ignored: the server always re-verifies with the provider | `webhook.test.ts` |
| Illegal status transition (for example DELIVERED → PENDING) | Rejected by the state machine. Only the payment system can set PAID | unit + integration |
| Return restock | Per item on return receipt; whole-order restock does not double-count (D2) | integration test |
| Concurrent admin transitions | Order row locked with `SELECT … FOR UPDATE` | code review |
| Unpaid online orders abandoned | Cancelled and stock released by `expireUnpaidOrders`, which needs the cron endpoint scheduled (D8) | code review + existing test of the function |

## 7. Mock implementations and missing external credentials

| Item | State | What is needed |
|---|---|---|
| **Mock payment provider** | Works end to end, including a hosted test page, success and failure, and a signed webhook. Disabled in production unless `PAYMENTS_MOCK_ENABLED=true` **and** `PAYMENTS_MOCK_ALLOW_IN_PRODUCTION=true`. The second flag exists only for the automated e2e run | Keep both unset in any real deployment |
| **Chapa** | Interface prepared, **not implemented**. Selecting it raises a clear "not configured" error. No endpoints or formats were invented | Official API documentation, merchant account, secret key, webhook secret |
| **ArifPay** | Same as Chapa | Official API documentation, merchant credentials |
| SMS or email notifications | Not implemented | Provider account (for example an Ethiopian SMS gateway) |
| Phone-number verification (OTP) | Not implemented | SMS provider |
| Image storage | Local disk (`UPLOAD_DIR`) | Object storage, for multi-server hosting |
| Brand, images, products, suppliers, delivery fees, policy texts | **Placeholders**, clearly labelled ("Brand Name", "Sample …" suppliers and products, "development placeholder" SVG garments) | Real content from the business; legal review of Privacy and Terms |

## 8. Remaining risks

**Security**
1. Phone numbers are not verified. The per-phone cap on unconfirmed orders (D3) can be bypassed with made-up numbers. Pay-on-delivery fraud still has to be handled operationally, for example by calling to confirm before dispatch. OTP is the proper fix.
2. Per-IP limits depend on `TRUST_PROXY=true` behind a correctly configured proxy. Without it, only the login limit (per account identifier) and the per-phone cap apply.
3. Records in the rate-limit table are never cleaned up. Growth is slow, but it needs a periodic purge.
4. **No Content-Security-Policy header.** `X-Frame-Options`, `nosniff`, `Referrer-Policy` and `Permissions-Policy` are set. React escapes all output, and the only raw-HTML insertion is escaped JSON-LD.
5. CSRF protection relies on:
   - the Next.js Server Action origin check;
   - `SameSite=Lax` cookies;
   - authentication on the three API routes: a signature on the webhook, a bearer secret on cron, and read-only access on media.

   This is the framework's standard model. It has not been independently penetration-tested.
6. Admin has a single role and **no two-factor authentication**.
7. Uploaded images are checked by magic bytes (JPEG, PNG, WebP only; 8 MB limit) and served with `nosniff`. They are not re-encoded, so image metadata such as camera GPS is kept.

**Operations**

8. There is no monitoring, alerting, backup automation or log retention policy. That is deployment work.
9. Images are served `unoptimized` and there is no CDN. This is acceptable for a beta and should be revisited for performance.

**Testing gaps**

10. The per-IP rate limits, the cron endpoint and the admin session lifetime have no automated tests.
11. No load test has been run. No automated accessibility scan has been run. No real iOS Safari testing has been done.
12. The automated overflow test checks only page-level horizontal scroll. D15 was found by reviewing screenshots, not by that test.

**Design research**

13. The reference sites (ASOS, Myntra, Namshi) could not be loaded from this environment. The design is based on documented, general patterns, as `docs/DESIGN.md` states. No assets or proprietary design elements were copied.

## 9. Safety verdicts

| Question | Verdict | Conditions |
|---|---|---|
| **Safe for internal testing?** | **Yes** | Use the seed data; the mock payment provider may be enabled in development |
| **Safe for a controlled customer beta?** | **Yes, with pay on delivery only**, a limited and known audience, and staff confirming orders by phone | Before inviting anyone: replace all placeholder content; get legal review of Privacy and Terms; set a strong admin password and HTTPS; set `NEXT_PUBLIC_SITE_URL` at build time; set `TRUST_PROXY=true` behind a proxy; schedule the cron endpoint with `CRON_SECRET`; enable database backups and error monitoring; keep the mock provider disabled |
| **Production-ready for the public?** | **No** | See section 10 |

## 10. Required before accepting real online payments publicly

1. **Implement a real provider (Chapa and/or ArifPay)**, strictly from its official documentation:
   - initiation;
   - server-side verification;
   - webhook signature verification using the provider's own documented scheme;
   - amount and currency check against the order;
   - refund handling.

   The order flow, idempotency, callback deduplication and "only verified payments mark PAID" logic already exist and are provider-agnostic. See `docs/PAYMENTS.md`.
2. **Test against the provider's sandbox** with the real webhook delivered to a public HTTPS URL. Cover success, failure, cancellation, duplicate and late callbacks, and payment after expiry.
3. **Reconciliation.** Add a daily comparison of provider settlements with PAID orders, and a policy for payments that arrive after an order was cancelled.
4. **Add a Content-Security-Policy** compatible with the provider's checkout pages, and review all security headers.
5. **Admin two-factor authentication**, and preferably separate staff roles. Admins can see customer data and change orders and refunds.
6. **Independent security review or penetration test**, focused on checkout, payment callbacks, order access and admin.
7. **Phone verification (OTP)** before checkout, or at least before high-value or pay-on-delivery orders.
8. **Operations:**
   - monitoring and alerting on payment-webhook failures;
   - database backups with a tested restore;
   - log retention without personal data;
   - a documented incident and refund procedure.
9. **Legal and compliance:**
   - reviewed Terms, Privacy and Returns pages;
   - the merchant agreement with the provider;
   - tax and receipt requirements, which are not modelled here (for example, VAT handling).
10. **Load test** checkout and stock reservation at the expected peak (for example, a campaign launch).

---

## Appendix: design and UX report (UI/UX brief)

**1. What we learned from the references.** The pages could not be accessed (risk 13), so this is based on well-documented patterns only.
- **ASOS:** dense, fast listing filters with removable chips, a strong size-and-fit focus, and easy returns information on the product page.
- **Myntra:** a mobile-first sticky add-to-bag bar; a size chart close to the size selector; "complete the look" cross-selling.
- **Namshi:** a clean regional storefront with clear gender-first navigation and delivery and payment reassurance near the top.

**2. Design direction: "warm editorial".**
- Warm paper and ink palette with one accent colour.
- A serif display face for headings and a neutral sans for the interface.
- Tall 3:4 product imagery.
- Generous whitespace, fewer and better sections, no fake urgency or invented reviews.

All tokens live in `src/app/globals.css`. Full rationale is in `docs/DESIGN.md`.

**3. Improved pages.**
- Home: hero, gender split, new-in rail, collections, statement pieces, complete the look, most wanted, service tiles.
- Listings: desktop sidebar plus mobile filter sheet, chips, sorting, empty states.
- Product page: colour and size radios, sold-out sizes, size-guide dialog, measurement accordion, mobile sticky bar, complete the look.
- Bag, checkout, confirmation, account, wishlist, the admin shell, the 404 and error pages.

**4. Preserved functionality.** Every server rule above was kept: pricing, stock, the state machine, payments and privacy. The UI work changed presentation only, and the full test suite passes.

**5. Files changed.**
- Mainly `src/components/store/*`, `src/components/ui/*` and `src/app/(store)/**`.
- In this audit, the files named in section 4.

All work is still **uncommitted**: the repository has only the "Initial commit from Create Next App". `git status` shows the full change set.

**6. Tests and results.** See section 2: 30 e2e tests across desktop and mobile, plus screenshot review of the home, listing, product and bag pages in both viewports.

**7. Remaining design issues.**
- The development placeholder garments make the shop look unfinished until real photography is added. That is deliberate and labelled.
- Real-device testing on iOS Safari and low-end Android is still needed.
- No automated accessibility scan has been run.
