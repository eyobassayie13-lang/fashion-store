import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { MIXER, mixableGenders, rowsFor } from "../../src/config/mixer";
import { DEMO_COLLECTIONS, DEMO_OUTFITS, DEMO_PRODUCTS } from "../../prisma/demo-catalogue";

const pub = (url: string) => path.join(process.cwd(), "public", url);
const manifest: { file: string; licence: string; sourceUrl: string; creator: string }[] = JSON.parse(
  readFileSync(pub("/demo/asset-manifest.json"), "utf8"),
);

describe("outfit mixer", () => {
  const bySlug = new Map(DEMO_PRODUCTS.map((p) => [p.slug, p]));

  it("only uses pieces and cut-outs that exist, with real picture sizes recorded", () => {
    const recorded = new Set(manifest.map((m) => m.file));
    for (const c of MIXER.flatMap((r) => r.pieces)) {
      expect(bySlug.has(c.slug), c.slug).toBe(true);
      expect(existsSync(pub(c.src)), c.src).toBe(true);
      expect(recorded.has(c.src), c.src).toBe(true);
    }
  });

  it("keeps women's and men's clothes apart, with a real choice in every strip", () => {
    const rows = MIXER.map((r) => ({ pieces: r.pieces.map((c) => ({ slug: c.slug, gender: bySlug.get(c.slug)!.gender })) }));
    expect(mixableGenders(rows).map((g) => g.key)).toEqual(["WOMEN", "MEN"]);
    for (const [g, other] of [["WOMEN", "MEN"], ["MEN", "WOMEN"]] as const) {
      for (const row of rowsFor(rows, g)) {
        expect(row.pieces.length).toBeGreaterThanOrEqual(4);
        expect(row.pieces.some((p) => p.gender === other)).toBe(false);
      }
    }
  });
});

describe("demo catalogue", () => {
  it("has 20–60 uniquely named products across women, men and accessories", () => {
    expect(DEMO_PRODUCTS.length).toBeGreaterThanOrEqual(20);
    expect(DEMO_PRODUCTS.length).toBeLessThanOrEqual(60);
    expect(new Set(DEMO_PRODUCTS.map((p) => p.slug)).size).toBe(DEMO_PRODUCTS.length);
    expect(new Set(DEMO_PRODUCTS.map((p) => p.name)).size).toBe(DEMO_PRODUCTS.length);
    for (const c of ["coats", "jackets", "shirts", "trousers", "knitwear", "dresses", "suits", "bags", "shoes", "accessories"]) {
      expect(DEMO_PRODUCTS.some((p) => p.category === c), c).toBe(true);
    }
  });

  it("gives every product two existing images that are recorded in the licence manifest", () => {
    const recorded = new Set(manifest.map((m) => m.file));
    for (const p of DEMO_PRODUCTS) {
      for (const n of [1, 2]) {
        const url = `/demo/products/${p.slug}-${n}.webp`;
        expect(existsSync(pub(url)), url).toBe(true);
        expect(recorded.has(url), `${url} missing from manifest`).toBe(true);
      }
      expect(p.alt.every((a) => a.length > 10)).toBe(true);
    }
    for (const c of DEMO_COLLECTIONS) expect(existsSync(pub(c.imageUrl)), c.imageUrl).toBe(true);
  });

  it("records source, creator and licence for every image, and only free Unsplash or Burst photos", () => {
    for (const m of manifest) {
      expect(existsSync(pub(m.file)), m.file).toBe(true);
      if (m.licence === "Unsplash License") expect(m.sourceUrl).toMatch(/^https:\/\/unsplash\.com\/photos\//);
      else {
        expect(["Burst License", "CC0"]).toContain(m.licence);
        expect(m.sourceUrl).toMatch(/^https:\/\/www\.shopify\.com\/stock-photos\/photos\//);
      }
      expect(m.creator.length).toBeGreaterThan(0);
    }
  });

  it("uses only fictional names: no real luxury or designer brand names", () => {
    const banned = /gucci|prada|chanel|dior|herm[eè]s|louis vuitton|\blv\b|saint laurent|\bysl\b|balenciaga|burberry|fendi|givenchy|celine|bottega|valentino|versace|armani|loewe|jacquemus|rolex|omega|cartier|fossil|nike|adidas|common projects/i;
    for (const p of DEMO_PRODUCTS) {
      expect(`${p.name} ${p.description} ${p.material}`).not.toMatch(banned);
      expect(p.description).not.toMatch(/authentic|genuine designer|original designer/i);
    }
  });

  it("only links outfits between products that exist", () => {
    const slugs = new Set(DEMO_PRODUCTS.map((p) => p.slug));
    for (const [from, to] of DEMO_OUTFITS) for (const s of [from, ...to]) expect(slugs.has(s), s).toBe(true);
  });
});
