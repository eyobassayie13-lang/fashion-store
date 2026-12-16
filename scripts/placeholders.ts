/**
 * Generates original, clearly-labelled development placeholder images:
 *   public/placeholders/campaign-*.svg            (abstract editorial compositions)
 *   public/placeholders/products/<garment>-<colour>-<view>.svg  (flat garment silhouettes)
 * No photography or third-party artwork is used. Replace with real brand imagery before launch.
 *
 *   pnpm placeholders
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT = path.join(process.cwd(), "public", "placeholders");
const PRODUCTS = path.join(OUT, "products");
mkdirSync(PRODUCTS, { recursive: true });

export const GARMENTS = ["tshirt", "shirt", "knit", "jacket", "trousers", "shorts", "dress", "skirt", "top"] as const;
export type Garment = (typeof GARMENTS)[number];

const SHAPES: Record<Garment, string> = {
  tshirt: `<path d="M98 78 L128 64 Q150 80 172 64 L202 78 L246 120 L222 146 L204 132 L204 330 L96 330 L96 132 L78 146 L54 120 Z"/>`,
  top: `<path d="M112 70 Q150 92 188 70 L196 84 Q190 120 204 150 L210 320 L90 320 L96 150 Q110 120 104 84 Z"/>`,
  shirt: `<path d="M98 76 L130 62 L150 84 L170 62 L202 76 L238 190 L256 300 L228 306 L206 200 L206 336 L94 336 L94 200 L72 306 L44 300 L62 190 Z"/><path d="M130 62 L150 96 L170 62" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="3"/><path d="M150 96 V336" stroke="rgba(0,0,0,.14)" stroke-width="2"/>${[120, 160, 200, 240, 280, 320].map((y) => `<circle cx="150" cy="${y}" r="3" fill="rgba(0,0,0,.22)"/>`).join("")}`,
  knit: `<path d="M100 74 L130 62 Q150 76 170 62 L200 74 L236 186 L254 306 L228 312 L206 206 L206 318 Q150 330 94 318 L94 206 L72 312 L46 306 L64 186 Z"/><path d="M96 300 H204 M96 308 H204 M96 316 H204" stroke="rgba(0,0,0,.12)" stroke-width="2"/>`,
  jacket: `<path d="M96 70 L130 58 L150 150 L170 58 L204 70 L242 190 L258 314 L230 320 L210 206 L210 340 L90 340 L90 206 L70 320 L42 314 L58 190 Z"/><path d="M130 58 L118 120 L150 150 M170 58 L182 120 L150 150" fill="none" stroke="rgba(0,0,0,.2)" stroke-width="3"/><path d="M150 150 V340" stroke="rgba(0,0,0,.16)" stroke-width="2"/>`,
  trousers: `<path d="M100 56 H200 L214 344 H166 L150 132 L134 344 H86 Z"/><path d="M100 70 H200" stroke="rgba(0,0,0,.15)" stroke-width="3"/>`,
  shorts: `<path d="M98 110 H202 L218 250 H162 L150 172 L138 250 H82 Z"/><path d="M98 124 H202" stroke="rgba(0,0,0,.15)" stroke-width="3"/>`,
  dress: `<path d="M124 56 Q150 72 176 56 L186 70 Q178 110 192 134 L246 340 H54 L108 134 Q122 110 114 70 Z"/><path d="M108 134 Q150 146 192 134" fill="none" stroke="rgba(0,0,0,.15)" stroke-width="3"/>`,
  skirt: `<path d="M106 110 H194 L240 324 H60 Z"/><path d="M106 124 H194" stroke="rgba(0,0,0,.15)" stroke-width="3"/>`,
};

const BACKGROUNDS = ["#efebe5", "#e9e4dc"];

function label(y: number, size = 9) {
  return `<text x="150" y="${y}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${size}" letter-spacing="2" fill="rgba(22,21,20,.45)">DEVELOPMENT PLACEHOLDER</text>`;
}

export function garmentSvg(garment: Garment, hex: string, view: 1 | 2): string {
  const bg = BACKGROUNDS[view - 1];
  const transform = view === 2 ? `transform="translate(-75 -60) scale(1.5)"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" width="900" height="1200" role="img" aria-label="Placeholder ${garment} illustration">
<rect width="300" height="400" fill="${bg}"/>
<ellipse cx="150" cy="372" rx="90" ry="6" fill="rgba(0,0,0,.05)"/>
<g ${transform} fill="${hex}" stroke="rgba(0,0,0,.12)" stroke-width="1.5" stroke-linejoin="round">${SHAPES[garment]}</g>
${label(390)}
</svg>`;
}

function campaign(name: string, w: number, h: number, palette: [string, string, string, string], garments: [Garment, string][]) {
  const [bg, arch, floor, accent] = palette;
  const cell = w / (garments.length + 1);
  const figures = garments
    .map(([g, hex], i) => {
      const scale = (h * 0.62) / 400;
      const x = cell * (i + 1) - 150 * scale;
      const y = h * 0.86 - 360 * scale;
      return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${hex}" stroke="rgba(0,0,0,.10)" stroke-width="1.5">${SHAPES[g]}</g>`;
    })
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Campaign image placeholder">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="${floor}"/></linearGradient></defs>
<rect width="${w}" height="${h}" fill="url(#g)"/>
<path d="M${w * 0.5 - h * 0.34} ${h * 0.88} V${h * 0.42} A${h * 0.34} ${h * 0.34} 0 0 1 ${w * 0.5 + h * 0.34} ${h * 0.42} V${h * 0.88} Z" fill="${arch}"/>
<circle cx="${w * 0.82}" cy="${h * 0.2}" r="${h * 0.07}" fill="${accent}" opacity=".55"/>
<rect y="${h * 0.86}" width="${w}" height="${h * 0.14}" fill="${floor}"/>
${figures}
<text x="${w - 24}" y="${h - 22}" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="${Math.max(12, h * 0.016)}" letter-spacing="3" fill="rgba(22,21,20,.5)">CAMPAIGN IMAGE PLACEHOLDER: REPLACE WITH BRAND PHOTOGRAPHY</text>
</svg>`;
  writeFileSync(path.join(OUT, `${name}.svg`), svg);
}

/** Colours used by the sample catalogue (kept in sync with prisma/seed.ts). */
export const COLOURS: Record<string, string> = {
  ivory: "#f1ebdf",
  black: "#1d1c1b",
  navy: "#1f2a44",
  olive: "#5d6239",
  sand: "#d6c4a5",
  terracotta: "#a9512f",
  "sky-blue": "#a9c3dd",
  charcoal: "#3b3a39",
  white: "#fbfaf7",
  burgundy: "#6b2430",
  camel: "#b48a5a",
  sage: "#a3b09a",
  rust: "#9c4a22",
  denim: "#4a6383",
  cream: "#efe4cc",
  forest: "#2f4a3a",
  stone: "#bdb3a3",
  "dusty-pink": "#d9b2ad",
  mustard: "#c99a2e",
};

export function productImagePath(garment: Garment, colour: string, view: 1 | 2) {
  return `/placeholders/products/${garment}-${colour}-${view}.svg`;
}

function main() {
  for (const g of GARMENTS) {
    for (const [name, hex] of Object.entries(COLOURS)) {
      for (const view of [1, 2] as const) writeFileSync(path.join(PRODUCTS, `${g}-${name}-${view}.svg`), garmentSvg(g, hex, view));
    }
  }
  campaign("campaign-hero", 1800, 1100, ["#e8dccb", "#d9c6ab", "#cdb89b", "#a9512f"], [["dress", "#a9512f"], ["jacket", "#1f2a44"], ["shirt", "#f1ebdf"], ["trousers", "#5d6239"]]);
  campaign("campaign-women", 1200, 1000, ["#eee3d6", "#dcc7b4", "#d1bba4", "#d9b2ad"], [["dress", "#6b2430"], ["top", "#efe4cc"], ["skirt", "#b48a5a"]]);
  campaign("campaign-men", 1200, 1000, ["#e3e1da", "#cbc6b9", "#bdb7a8", "#1f2a44"], [["shirt", "#a9c3dd"], ["jacket", "#3b3a39"], ["trousers", "#d6c4a5"]]);
  campaign("campaign-story", 1400, 1100, ["#ebe4d8", "#d8cbb6", "#cbbca4", "#5d6239"], [["knit", "#2f4a3a"], ["dress", "#c99a2e"]]);
  console.log(`Placeholders written to ${path.relative(process.cwd(), OUT)}`);
}

if (process.argv[1] && process.argv[1].endsWith("placeholders.ts")) main();
