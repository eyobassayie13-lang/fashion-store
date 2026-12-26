# Design system

_Creative direction and design system, Milestone 2 (17 December 2026). Implementation: tokens in `src/app/globals.css`, fonts in `src/app/layout.tsx`, primitives in `src/components/ui/*`, store components in `src/components/store/*`._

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

## 2. Creative direction

**Brand personality.** Calm, precise, warm and unhurried. The store is confident enough to say little: it describes cloth, cut and care honestly and lets the photographs carry the mood. It is a considered wardrobe from Addis Ababa, not a "luxury" costume.

**The mix.**
- **70% quiet luxury.** Generous space, a restrained palette, small sentence-case interface text, hairline rules and no visual noise.
- **20% editorial.** Large photography, asymmetric compositions, an elegant light serif used at display sizes only, and the occasional italic.
- **10% contemporary African identity.**
  - A woven border motif drawn for this brand, inspired by the *tibeb* bands of Ethiopian hand-woven cloth. It is a simple stepped-diamond line used in exactly three places.
  - Product lines named after Ethiopian landscapes.
  - A deep oxide accent drawn from highland earth and spice.
  - Amharic place names alongside English (አዲስ አበባ, Addis Ababa).

**Principles.**
1. **Photography first.** Interface elements frame the image; they never compete with it. No gradients over photos.
2. **Say less.** One small caption beats a headline, a sub-headline and two buttons.
3. **Vary the rhythm.** No two consecutive homepage sections share a composition.
4. **Honest by default.** Concept pieces are labelled. There is no urgency, no fake reviews and no invented partners.
5. **Usability is not negotiable.** Touch targets are at least 44 px, visible focus states, real buttons and labels, AA contrast.

## 3. Colour

| Token | Hex | Role |
|---|---|---|
| `--paper` (ivory) | `#F4F0E9` | Page background |
| `--surface` (bone) | `#FAF8F3` | Raised panels, forms, the bag summary |
| `--stone` | `#E7E0D5` | Image wells, the footer, quiet bands |
| `--line` | `#DAD1C4` | Hairline rules and borders |
| `--taupe` | `#9A8B7D` | Secondary marks, inactive states and the motif on stone (decorative, never body text) |
| `--ink` (charcoal) | `#23211E` | Text and primary buttons |
| `--ink-soft` | `#46413B` | Body text |
| `--muted` | `#6F675E` | Captions and secondary text (5.1:1 on ivory) |
| `--accent` (oxide) | `#7A3A27` | The single accent: active states, links in running text, motif highlights, concept labels (7.6:1 on ivory) |
| `--accent-soft` | `#EFE3DA` | Tinted notice backgrounds |

Status colours (success, danger, warning) are kept muted, for forms and admin only. There is no gold, no black-and-gold and no gradients.

## 4. Typography

- **Display: Newsreader** (light 300 and regular 400, plus light italic). A contemporary editorial serif with optical sizing, used only at 28 px and above.
- **Text and interface: Hanken Grotesk** (400 and 500). Crisp and warm at small sizes.
- Both are self-hosted through `next/font`, preloaded and served with `font-display: swap`. There are no runtime requests to Google.
- The Ethiopic script uses the visitor's system font, so no extra download.

| Style | Size (mobile → desktop) | Weight / leading | Use |
|---|---|---|---|
| `display-xl` | 3.25rem → 7rem | Newsreader 300, 0.95 | Hero only |
| `display-l` | 2.5rem → 4.5rem | 300, 1.0 | Section statements |
| `display-m` | 2rem → 3rem | 300, 1.05 | Page titles, section titles |
| `display-s` | 1.5rem → 1.875rem | 400, 1.15 | Card titles in editorial blocks, product title |
| body | 15px | Hanken 400, 1.65 | Running text |
| UI | 13–14px | Hanken 400/500, 1.4, sentence case | Navigation, buttons, labels, captions |
| micro | 11–12px | Hanken 500, +0.04em | Badges, legal text |

Letter-spaced capitals are used only for the wordmark.

## 5. Space, grid and ratios

- **Spacing scale (px):** 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 160. Sections are 96–160 px apart on desktop and 64–96 px on mobile.
- **Grid:** 12 columns. Page margin is 20 px on mobile and 40 px from `lg`. Column gaps are 12 px on mobile and 24 px on desktop. Content is capped at 1600 px; campaign images run full-bleed.
- **Image ratios:**
  - 3:4 for products everywhere;
  - 4:5 for editorial portraits;
  - 16:9 for the desktop campaign, with a dedicated **3:4 portrait crop on mobile** (art-directed, not squeezed).

## 6. Components

- **Buttons.** Sentence case, Hanken 500, 14px, 48px tall, square corners.
  - Primary: charcoal fill.
  - Secondary: 1px charcoal outline.
  - Tertiary: a text link with a 1px underline at 4px offset.
  - Hover darkens or fills. Focus shows a 2px charcoal outline at 2px offset.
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
- **Tibeb motif.** An original 8px stepped-diamond line, taupe with oxide accents, used only in the footer, the brand-philosophy divider and the "About this demo" page.

## 7. Motion

- Durations of 180–600 ms, easing `cubic-bezier(.2,.7,.2,1)`.
- **Uses:**
  - image cross-fade;
  - menu fade;
  - section reveal (12px rise plus fade, once, via IntersectionObserver);
  - the add-to-bag confirmation panel;
  - the gallery viewer.
- No parallax, no scroll-jacking, no autoplaying carousels.
- `prefers-reduced-motion` turns all of it off.

## 8. Responsive rules

Designed at 1440, 768 and 393 px.
- **Mobile layouts are composed, not shrunk:**
  - the hero switches to its portrait crop with type over the sky;
  - two-image pairs stack;
  - horizontal product rails scroll with snap;
  - the product gallery becomes a swipeable strip with a counter;
  - a sticky add-to-bag bar appears.
- No horizontal page overflow at any width.
