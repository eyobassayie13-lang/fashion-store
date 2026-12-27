# Design system: the outfit mixer

_Storefront v3, 27 December 2026. Keeps the outfit mixer; replaces the sky, sun and coral palette after the owner asked for the feel of established streetwear stores (reference: Sidemen Clothing). Tokens: `src/app/globals.css`. Font: `src/app/layout.tsx`._

## The idea

The store is an outfit you build with your thumb. The homepage opens on a Women or Men switch and three strips (tops, bottoms, extras) that swipe on their own while one black bar adds up the price. Below it, each campaign is one full-width photo, one name and one button, followed straight away by its pieces. The interface stays neutral so clothes and photographs bring the colour.

Made for young shoppers in Addis Ababa, on phones first.

## Colour

| Token | Hex | Role |
|---|---|---|
| `paper`, `surface` | #ffffff | Page, header, labels, sheets |
| `mist`, `stone` | #eceef0 | Page bands, image wells, first mixer strip |
| `fog` | #dfe2e6 | Second strip, "Wear it with" |
| `slate` | #cfd4da | Third strip, not-found and error pages |
| `ink` | #111317 | Text, primary buttons, totals, footer |
| `line` | #d3d7dc | Borders on controls and lists |
| `muted-ink` | #5a616b | Secondary text (class `text-muted-foreground`) |
| `brand` | #2140c8 | Links on hover, keyboard focus |

- `.on-ink` inverts the tokens for black areas; components inside need no special cases.
- Corners are 2-4px everywhere, set once through the `--radius-*` theme values.
- The only gradients are the dark fades that keep white text readable on photos.

## Type

Familjen Grotesk for everything, self-hosted. Weight and size do the work: `.display` (700, tight) with sizes `-xl`, `-l`, `-m`, `-s`; body is 16px; UI labels are 600. Sentence case, no small labels above headings.

## Parts

- **White label**: name and price, over a strip or photo. Used in the mixer and collections.
- **Product card**: 3:4 photo with a "New" or "Sold out" tag and a square quick-add button; name, price and colours sit underneath.
- **Campaign**: photo (upright version on phones), name, one button, then a rail of its pieces.
- **Black bar**: always the total on the left and the one main action on the right (mixer, sheets, product page on phones, bag, filters).
- **Sheets** (`src/components/kit/sheet.tsx`, shadcn on Base UI): bag, quick add, sizes, filters, search and menu open over the page, so shoppers keep their place.
- **OutfitPicker**: sizes for one or many pieces and one button. Everything that adds pieces outside the product page uses it.
- Product grids run edge to edge with 2px gaps.
- Icons: Lucide only, via `src/components/ui/icons.tsx`.
- Controls are at least 44px high. Focus is a 3px outline.

## Motion

- Mixer strips slide into line once on load (GSAP). The total counts to its new value.
- Swiping is native scroll-snap. Sheets slide in 400ms and out in 200ms.
- All of it is off for people who ask for reduced motion.

## Photography

Women's and men's clothes never mix: the mixer splits by each product's department, and unisex shoes and extras appear in both. A department needs at least one piece in every strip to be offered.

The mixer needs cut-outs with transparent backgrounds in `public/demo/cutouts`, listed in `src/config/mixer.ts`. To add a piece: photograph it on a plain background, remove the background, crop tops at the waist and trousers from the waist down, save as WebP about 760px high, then add its slug, size and scale to the config (`flush` for photos cropped at the neck or hair). Sold-out or hidden pieces are skipped automatically. If no department can fill every strip, the homepage opens with the first campaign instead.

## Honesty rules

Concept labels, the demo notice and the sandbox checkout note stay. No countdowns, stock pressure, invented reviews or supplier names.
