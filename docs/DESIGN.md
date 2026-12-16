# Design direction and design system

## 1. Research method and its limits

The brief named three references: **ASOS** (primary), **Myntra** (secondary) and **Namshi** (regional). I tried to inspect all three live sites, but every automated request from this environment failed:

- HTTP/2 connection errors;
- timeouts on the ASOS and Namshi homepages;
- the fetching tool's own domain-safety policy blocking all three domains.

**No pages, screenshots or assets from these sites were collected or copied.** The comparison below therefore rests on general, publicly known characteristics of how these stores are organised. It is not a fresh audit, and details may have changed. To make it more precise, share screenshots of the pages you like and I will update this document and the UI.

## 2. What each reference does well (patterns, not visuals)

| Area | ASOS | Myntra | Namshi | What we take |
| --- | --- | --- | --- | --- |
| Navigation | Splits the store by Women / Men first, with large category menus | Department first, dense mega menu | Department first, with bilingual and regional context | Women / Men at the top. A mega menu on desktop and a full-screen drawer with Women and Men tabs on mobile. |
| Listing | Big product images, quick save (heart), sort, and filters at the top | A persistent left filter sidebar with counts, and visible applied-filter chips | Simple grid with a filter drawer on mobile | A Myntra-style sidebar on desktop. A full-screen filter and sort sheet on mobile. Removable chips. Counts on categories. The URL holds the filters, so they can be shared. |
| Product page | Large images, a clear size selector and a strong single call to action, plus "Buy the look" | Size chart and fit information close to the size buttons | Clear delivery and returns promises near the call to action | Size selection with sold-out states, a size guide built from **real garment measurements**, "Complete the look" assembled by the team, and delivery, pay-on-delivery and exchange information next to the button. |
| Trust and services | Delivery and returns information in the header strip | Cash-on-delivery messaging | Local delivery and easy returns | An announcement strip and service tiles that are **driven by real settings** (delivery, pay on delivery, the exchange window), with no invented claims. |
| Mobile | Sticky "add to bag" | Bottom sheets | Thumb-reachable actions | A sticky add-to-bag bar, swipeable gallery and product rails, a filter sheet, and tap targets of 44 px or more. |

## 3. What we deliberately do **not** do

All of the following are business rules for this MVP, not just style choices:

- No countdown timers, no "only X left!" unless the stock is real, and no fake "trending" or "x people viewing".
- No invented testimonials, ratings, follower counts or discounts.
- No marketplace look. A single brand voice matters more than density, so there are fewer badges than Myntra and fewer promotional banners than ASOS.
- No copied logos, imagery, iconography, colours or layouts. All illustrations are original SVG placeholders, clearly labelled as such, and the icons are simple hand-drawn strokes.

## 4. Our direction: "warm editorial"

The aim is a premium, calm, magazine-like presentation. It should feel more considered than a mass-market marketplace while staying fast and practical on a mid-range Android phone over mobile data.

### Tokens (`src/app/globals.css`)

| Token | Value | Use |
| --- | --- | --- |
| `--paper` | `#faf8f5` | page background (warm off-white) |
| `--surface` | `#ffffff` | cards, forms, summaries |
| `--stone` | `#efebe5` | image wells, chips, quiet fills |
| `--line` | `#e2ddd5` | hairline borders |
| `--ink` / `--ink-soft` / `--muted` | `#161514` / … / `#6e6862` | text hierarchy; ink is also the primary button colour |
| `--accent` | `#9c3d24` (terracotta) | the only accent: eyebrows, "only N left" (real stock only), active hearts |
| success / danger / warning | muted green / red / ochre with soft backgrounds | form states, admin status pills |

- **Type:** Fraunces (an editorial serif) for display headings, Inter for the interface. Uppercase tracked labels (`.eyebrow`) mark sections.
- **Imagery:** a 3:4 portrait ratio everywhere (grid, product page, bag, orders), so that catalogue photography lines up. A second image appears on hover on desktop.
- **Shape:** square corners and hairline borders. Buttons are solid ink, ink outline or text links, with no gradients and no shadows.
- **Spacing:** generous vertical rhythm between homepage sections (80–96 px). Grids are two columns on mobile and three to four on desktop.
- **Motion:** only subtle image zoom and fades, all disabled when the visitor prefers reduced motion.
- **Accessibility:**
  - a skip link and visible focus outlines;
  - real `<button>`, `<label>` and `<fieldset>` elements;
  - sold-out sizes are announced to screen readers;
  - `aria-live` for bag and filter updates;
  - colour contrast of ink on paper is well above WCAG AA.

### Components

- **UI:** `components/ui/*` provides Button, ButtonLink, form fields, Price, Stars, EmptyState, Breadcrumbs, Pagination and Notice.
- **Store:** `components/store/*` provides Header, MegaMenu, MobileMenu, ProductCard and ProductGrid, ProductRail, FilterPanel, CatalogView, PurchasePanel (size, colour, size guide and sticky bar), OutfitItem, CheckoutForm, OrderDetail, ReviewForm and RichText.
- **Admin:** a separate, denser, utilitarian style on the same tokens (`components/admin/ui.tsx`). The dark ink sidebar marks it clearly as the back office.

### Changing the look

The brand name, logo and campaign images live in `src/config/brand.ts`. Colours and fonts live in `globals.css` and `app/layout.tsx`. Replacing those changes the entire site.
