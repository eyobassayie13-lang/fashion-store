// Draws the woven border (public/patterns/tibeb.svg) cell by cell, like a loom draft.
// Original pattern inspired by tibeb, the bands on Ethiopian hand-woven cloth. Run: node scripts/tibeb.mjs
import { writeFileSync } from "node:fs";

const W = 32;
const H = 22;
const JUNIPER = "#17382e";
const MESKEL = "#f0b429";
const LEAF = "#2b7350";
const COTTON = "#fcfcfa";

function cell(x, y) {
  const edge = Math.min(y, H - 1 - y); // the band mirrors top to bottom
  if (edge === 0) return MESKEL;
  if (edge === 1) return JUNIPER;
  if (edge === 2) return x % 4 < 2 ? COTTON : JUNIPER;
  if (edge === 3) return JUNIPER;
  const dy = Math.abs(y - (H - 1) / 2) - 0.5; // 0..6
  const big = Math.abs(x - (W - 1) / 2) - 0.5 + dy;
  if (big <= 1) return JUNIPER;
  if (big <= 3) return COTTON;
  if (big <= 4) return JUNIPER;
  if (big <= 7) return MESKEL;
  if (big <= 8) return JUNIPER;
  if (big <= 10) return LEAF;
  const small = Math.min(x, W - 1 - x) + dy; // half diamonds that join across the repeat
  if (small <= 0) return COTTON;
  if (small <= 1) return JUNIPER;
  if (small <= 3) return MESKEL;
  return JUNIPER;
}

let rects = "";
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; ) {
    const fill = cell(x, y);
    let end = x + 1;
    while (end < W && cell(end, y) === fill) end++;
    if (fill !== JUNIPER) rects += `<path fill="${fill}" d="M${x} ${y}h${end - x}v1H${x}z"/>`;
    x = end;
  }
}
writeFileSync(
  new URL("../public/patterns/tibeb.svg", import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges"><path fill="${JUNIPER}" d="M0 0h${W}v${H}H0z"/>${rects}</svg>\n`,
);
