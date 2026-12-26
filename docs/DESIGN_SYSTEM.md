# Design system

_Creative direction and design system. "The woven edge", 26 December 2026; it replaces the ivory-and-serif look of Milestone 2 (17 December 2026). Implementation: tokens in `src/app/globals.css`, fonts in `src/app/layout.tsx`, primitives in `src/components/ui/*`, store components in `src/components/store/*`._

## 1. Audit summary (Phase A)

**Keep.**
- The architecture and server-rendered pages.
- The honest copy and the demo safeguards.
- The 3:4 product image system.
- The product-page functionality: variants, size guide, measurements and complete-the-look.
- The accessible markup: labels, fieldsets, skip link and focus outlines.
- The licensed photography set.

**Change.** These are the patterns that made the store look like a "luxury template" rather than a brand:
1. An uppercase, letter-spaced eyebrow above every heading, and uppercase tracked buttons and navigation. Real premium houses use small sentence-case text and let the photography lead.
2. A hero darkened by gradients, with a big serif headline and two buttons stacked over the photo.
3. Repetition: four identical 4-across product rows on the homepage, each introduced the same way (eyebrow, serif heading, link).
4. Generic type. Cormorant Garamond is the default "luxury" serif of templates, and Inter is the default interface sans.
5. Inconsistent photography: cool studio shots, warm street shots, a green-tinted slip dress, a pink backdrop and one black-and-white tile.
6. Every image served at full size: a 1200 px file for a 160 px thumbnail, a 2400 px hero on phones.
7. A heavy black footer against an otherwise light, quiet site.
8. Almost no African identity beyond product names.
9. A thin About page and a generic sign-in form.

## 2. Creative direction: the woven edge

On a habesha dress, plain white cotton carries one rich woven border. The store works the same way: everything is quiet except one band.

**Principles.**
1. **One bold thing.** The woven band is the only decoration. It closes the homepage hero and opens the footer, and appears nowhere else.
2. **Photography stays clean.** No text or gradients over photos.
3. **Products early.** New arrivals, with prices, come straight after the hero.
4. **Honest by default.** Concept pieces are labelled. There is no urgency, no fake reviews and no invented partners.
5. **Usability is not negotiable.** Touch targets are at least 44 px, visible focus states, real buttons and labels, AA contrast.

## 3. Colour

| Token | Hex | Role |
|---|---|---|
| `--paper` (cotton) | `#FCFCFA` | Page background |
| `--surface` | `#FFFFFF` | Raised panels, forms, the bag summary |
| `--stone` | `#EDF0EB` | Image wells, quiet bands |
| `--line` | `#D6DCD5` | Hairline rules and borders |
| `--ink` (juniper) | `#17382E` | Text and primary buttons (12.5:1 on cotton) |
| `--ink-soft` | `#35534A` | Body text |
| `--muted` | `#586860` | Captions and secondary text (5.7:1 on cotton) |
| `--accent` (leaf) | `#2B7350` | Hover and active states, concept labels (5.6:1 on cotton) |
| `--accent-soft` | `#E2EEE6` | Tinted notice backgrounds |
| `--meskel` (daisy yellow) | `#F0B429` | The woven band, and accents on juniper. Never text on cotton: contrast is too low |

**Juniper surfaces.** Add `.on-juniper` to a section and the same tokens invert inside it, so buttons, links and captions need no special cases. Used by the tailoring block and the footer.

Status colours (success, danger, warning) are kept muted, for forms and admin only.

## 4. Typography

- **Display: Archivo**, semibold and slightly expanded (`font-stretch: 112%`). Never italic.
- **Text and interface: Hanken Grotesk** (400 and 500).
- **Amharic: Noto Sans Ethiopic**, applied to anything marked `lang="am"`. Not preloaded.
- All are self-hosted through `next/font` with `font-display: swap`. There are no runtime requests to Google.

| Style | Size (mobile → desktop) | Use |
|---|---|---|
| `display-xl` | 2.75rem → 5.75rem | Homepage hero only |
| `display-l` | 2.125rem → 3.75rem | Section statements |
| `display-m` | 1.625rem → 2.375rem | Page and section titles |
| `display-s` | 1.1875rem → 1.4375rem | Small titles in lists |
| `wordmark` | set where used | The brand name, until there is a logo |
| body | 15px | Running text |
| UI | 13–14px | Navigation, buttons, labels, captions |
| micro | 11–12px | Badges, legal text |

## 5. Space, grid and ratios

- **Spacing scale (px):** 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 160. Sections are 96–160 px apart on desktop and 64–96 px on mobile.
- **Grid:** 12 columns. Page margin is 20 px on mobile and 40 px from `lg`. Column gaps are 12 px on mobile and 24 px on desktop. Content is capped at 1600 px; campaign images run full-bleed.
- **Image ratios:**
  - 3:4 for products everywhere;
  - 4:5 for editorial portraits;
  - 16:9 for the desktop campaign, with a dedicated **3:4 portrait crop on mobile** (art-directed, not squeezed).

## 6. Components

- **Buttons.** Sentence case, Hanken 500, 14px, 48px tall, square corners.
  - Primary: juniper fill.
  - Secondary: 1px juniper outline.
  - Tertiary: a text link with a 1px underline at 4px offset.
  - Hover darkens or fills. Focus shows a 2px juniper outline at 2px offset.
- **Borders and dividers.** 1px `--line` hairlines only. No shadows except the mega menu and dialogs, which use a very soft, wide shadow.
- **Navigation.**
  - Header: sentence-case links (Women, Men, Accessories, New in) on the left, the wordmark centred, and Search, Account, Saved and Bag (n) on the right as words on desktop, icons on mobile.
  - The header stays put while scrolling (sticky) and turns into a solid bar with a hairline.
  - The mega menu shows categories plus one editorial image.
  - The mobile drawer has department tabs.
- **Product card.**
  - A 3:4 image that cross-fades to the second view on hover. There is no zoom on cards.
  - Below the image: the name, then the price in muted text, then a quiet line such as "2 colours".
  - The heart is always visible on touch devices and appears on hover or focus on desktop.
  - A "Sold out" note shows only when true. There are no "New" boxes on cards.
- **Woven band (`.tibeb`).** An original pattern drawn cell by cell in `scripts/tibeb.mjs`, which writes `public/patterns/tibeb.svg`. Edit the script, not the SVG. Cells are 4 px, 5 px from `lg`; keep them whole pixels so the weave stays crisp.

## 7. Motion

- Durations of 180–600 ms, easing `cubic-bezier(.2,.7,.2,1)`.
- **Uses:**
  - image cross-fade;
  - menu fade;
  - one short rise-in of the hero text on load (sections do not animate on scroll);
  - the add-to-bag confirmation panel;
  - the gallery viewer.
- No parallax, no scroll-jacking, no autoplaying carousels.
- `prefers-reduced-motion` turns all of it off.

## 8. Responsive rules

Designed at 1440, 768 and 393 px.
- **Mobile layouts are composed, not shrunk:**
  - the hero photograph sits above the title, with a full-width button;
  - two-image pairs stack;
  - horizontal product rails scroll with snap;
  - the product gallery becomes a swipeable strip with a counter;
  - a sticky add-to-bag bar appears.
- No horizontal page overflow at any width.

## 9. Homepage order

1. Hero: title and button on plain cotton, photograph beside it, woven band beneath.
2. New arrivals, with prices.
3. Women and men.
4. Considered tailoring, on juniper.
5. Accessories by category.
6. Footer: woven band, service promises, newsletter, links.
