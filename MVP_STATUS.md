# MVP status

_Last updated: 17 December 2026, after Milestone 1 (premium demo). Audit findings: [FINAL_AUDIT_REPORT.md](FINAL_AUDIT_REPORT.md) (16 Dec 2026)._

**Milestone 1, premium demo (17 Dec 2026):**
- quiet-luxury redesign;
- 44 fictional concept products with licensed photography ([docs/ASSETS.md](docs/ASSETS.md));
- a configurable demo mode ([docs/DEMO_MODE.md](docs/DEMO_MODE.md)) with sandbox-only orders that never reach real reports;
- a new Accessories department.

**Summary:** feature-complete MVP, verified by automated tests and a production build. **Suitable for internal testing now.** Suitable for a **controlled customer beta with pay on delivery only**, once the placeholder content is replaced and the items under "Before a beta" are done. **Not ready to accept real online payments**: no real payment provider is integrated yet.

## Verification (17 Dec 2026, after Milestone 1)

| Check | Command | Result |
|---|---|---|
| Lint | `pnpm lint` | clean, 0 warnings |
| Type check | `next typegen && tsc --noEmit` | clean |
| Unit + integration | `pnpm test` | **93 / 93 passed** (11 files: 82 before Milestone 1, plus 5 catalogue-integrity and 6 demo-mode tests) |
| End-to-end (desktop 1440×900 + mobile Pixel 7, `DEMO_MODE=true`) | `pnpm test:e2e` | **38 passed, 0 failed**, 2 skipped by design (one mobile-only and one desktop-only test, each skipped in the other viewport) |
| Production build | `pnpm build` | succeeds, 0 warnings |

## Feature status

Legend: ✅ done and tested · 🟡 done, needs a real-world input · ⛔ not done

### Storefront
| Feature | Status | Notes |
|---|---|---|
| Home page (editorial sections, hidden when empty) | ✅ | e2e |
| Women / Men / New in / Collections / Search listings | ✅ | Filters (category, size, colour, price, sort), chips, pagination, empty states; e2e |
| Product page: gallery, colour/size, sold-out sizes, size guide | ✅ | Real measurements only; shows an honest message when none are recorded (e2e) |
| Bag: server-priced, stock-checked, discount codes | ✅ | |
| Checkout: guest + signed-in, Addis Ababa delivery zones, ET phone validation | ✅ | e2e (pay on delivery, mock online payment, failed-payment retry) |
| Order confirmation + guest order page (token protected) | ✅ | Wrong token returns a real 404 (e2e) |
| Accounts: register, sign in, profile, addresses, order history | ✅ | e2e |
| Wishlist | ✅ | |
| Verified-purchase reviews (moderated) | ✅ | Only customers with a delivered order can review |
| Editable pages: About, Contact, Shipping, Returns, Privacy, Terms | 🟡 | Seeded with clearly marked **placeholder text**. Replace before launch, especially Privacy and Terms (legal review) |
| SEO: metadata, product JSON-LD, sitemap, robots | ✅ | |

### Admin
| Feature | Status | Notes |
|---|---|---|
| Dashboard: sales, own-label vs partner, commissions, payouts, cost of goods, contribution margin, low stock | ✅ | Hand-checked figures in `tests/integration/hybrid-audit.test.ts` |
| Products, variants, images, measurements, collections, outfits | ✅ | Partner products cannot be published without an active supplier and agreement |
| Suppliers and agreements (consignment / commission / wholesale) | ✅ | Private: never sent to the storefront (tested) |
| Inventory and stock adjustments with movement log | ✅ | |
| Orders: state machine, notes, shipments, refunds, returns | ✅ | Only the payment system can set PAID |
| Discounts, delivery zones, content pages, settings, review moderation | ✅ | |

### Payments
| Provider | Status |
|---|---|
| Pay on delivery (cash / mobile money at the door) | ✅ |
| Mock online provider (development and testing only) | ✅ off in production unless `PAYMENTS_MOCK_ENABLED=true` |
| Chapa | ⛔ Prepared interface only. Not implemented: needs the official documentation and merchant credentials |
| ArifPay | ⛔ Same as Chapa |

## Before a controlled beta (pay on delivery only)
1. Replace the brand name, policy pages, delivery fees and the sample products and placeholder images with real content (see README "Pre-launch checklist").
2. Set a strong `ADMIN_PASSWORD`, a real `NEXT_PUBLIC_SITE_URL`, and leave `PAYMENTS_MOCK_ENABLED` unset.
3. Deploy behind HTTPS and a reverse proxy, and set `TRUST_PROXY=true` so per-IP rate limits take effect.
4. Schedule `POST /api/cron/expire-orders` (with `CRON_SECRET`) every 5–10 minutes.
5. Turn on database backups and basic uptime and error monitoring.

## Before accepting real online payments
See section 10 of FINAL_AUDIT_REPORT.md.
