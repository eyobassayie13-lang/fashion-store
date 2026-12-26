import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEMO_COLLECTIONS, DEMO_OUTFITS, DEMO_PRODUCTS } from "../../prisma/demo-catalogue";

const pub = (url: string) => path.join(process.cwd(), "public", url);
const manifest: { file: string; licence: string; sourceUrl: string; creator: string; unsplashId: string }[] = JSON.parse(
  readFileSync(pub("/demo/asset-manifest.json"), "utf8"),
);

describe("demo catalogue", () => {
  it("has 20–30 uniquely named products across women, men and accessories", () => {
    expect(DEMO_PRODUCTS.length).toBeGreaterThanOrEqual(20);
    expect(DEMO_PRODUCTS.length).toBeLessThanOrEqual(30);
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

  it("records source, creator and licence for every image, and only free Unsplash photos", () => {
    for (const m of manifest) {
      expect(existsSync(pub(m.file)), m.file).toBe(true);
      expect(m.licence).toBe("Unsplash License");
      expect(m.sourceUrl).toMatch(/^https:\/\/unsplash\.com\/photos\//);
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
