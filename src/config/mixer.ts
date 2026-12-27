/**
 * The homepage outfit mixer. Each piece needs a cut-out picture (transparent background) in
 * public/demo/cutouts; pieces that are not on sale or sold out are skipped automatically.
 * `scale` is the picture's height relative to its strip, so every piece reads at a similar size.
 * `flush` starts the picture at the very top of the strip, for photos that are cropped at the neck or hair.
 * Women's and men's pieces are split by the product's own department, so order here only sets who comes first.
 */
export type Cutout = { slug: string; src: string; width: number; height: number; scale: number; flush?: boolean };
type Row = { key: "top" | "bottom" | "finish"; label: string; pieces: Cutout[] };

const cut = (slug: string, width: number, height: number, scale: number, flush?: boolean): Cutout => ({ slug, src: `/demo/cutouts/${slug}.webp`, width, height, scale, flush });

export const MIXER: Row[] = [
  {
    key: "top",
    label: "Tops",
    pieces: [
      // Women
      cut("semera-cropped-tee", 573, 760, 1.3),
      cut("guna-mock-neck-knit", 561, 760, 1.36),
      cut("bole-soft-tailored-blazer", 482, 760, 1.5),
      cut("kolfe-leather-jacket", 503, 760, 1.4),
      cut("entoto-double-faced-wool-coat", 497, 760, 1.5),
      cut("dembel-poplin-shirt", 501, 760, 1.15, true),
      // Men
      cut("legehar-heavyweight-hoodie", 516, 760, 1.36),
      cut("menagesha-cable-knit-crew", 622, 760, 1.36),
      cut("mojo-leather-jacket", 545, 760, 1.4),
      cut("ziway-unstructured-blazer", 561, 760, 1.42),
      cut("adama-dotted-polo", 400, 760, 1.4),
      cut("abay-ribbed-roll-neck", 588, 760, 1.36),
      cut("sululta-heavyweight-hoodie", 592, 760, 1.2, true),
      cut("hawassa-band-collar-linen-shirt", 454, 760, 1.36),
      cut("chebera-camel-overcoat", 429, 760, 1.42),
      cut("danakil-double-breasted-coat", 395, 760, 1.42),
    ],
  },
  {
    key: "bottom",
    label: "Bottoms",
    pieces: [
      // Women
      cut("shala-denim-shorts", 760, 566, 1.0),
      cut("adaba-ribbed-midi-skirt", 597, 760, 1.3),
      cut("arba-straight-jean", 478, 760, 1.45),
      cut("wenchi-flared-tailored-trouser", 488, 760, 1.45),
      cut("chamo-striped-wide-leg-trouser", 661, 760, 1.25),
      // Men
      cut("akaki-straight-jean", 610, 760, 1.25),
      cut("gibe-pleated-wool-trouser", 760, 654, 1.1),
      cut("burayu-slim-jean", 371, 760, 1.5),
      cut("hayk-cotton-short", 447, 760, 1.45),
    ],
  },
  {
    key: "finish",
    label: "Shoes and extras",
    pieces: [
      // Women
      cut("gefersa-slingback-heel", 760, 513, 0.86),
      cut("hora-flap-shoulder-bag", 705, 760, 0.92),
      cut("legedadi-shoulder-bag", 760, 488, 0.84),
      // Men
      cut("dinsho-penny-loafer", 760, 714, 0.94),
      // Both
      cut("koka-leather-sneaker", 633, 760, 0.92),
      cut("jemo-knit-runner", 760, 296, 0.5),
      cut("awash-structured-tote", 477, 760, 0.92),
      cut("yeka-leather-backpack", 629, 760, 0.92),
      cut("sodere-woven-leather-belt", 660, 760, 0.9),
      cut("bishoftu-minimal-watch", 760, 649, 0.84),
    ],
  },
];

const GENDERS = [
  { key: "WOMEN", label: "Women" },
  { key: "MEN", label: "Men" },
] as const;
export type MixerGender = (typeof GENDERS)[number]["key"];

/** One department's strips. Unisex shoes and extras belong to both. */
export function rowsFor<P extends { gender: string }, R extends { pieces: P[] }>(rows: R[], gender: MixerGender): R[] {
  return rows.map((r) => ({ ...r, pieces: r.pieces.filter((p) => p.gender === gender || p.gender === "UNISEX") }));
}

/** Departments that can fill every strip. The homepage shows the mixer when there is at least one. */
export const mixableGenders = (rows: { pieces: { gender: string }[] }[]) => GENDERS.filter((g) => rowsFor(rows, g.key).every((r) => r.pieces.length > 0));

/** Ready-made outfits on the homepage, by main piece. */
export const LOOKS = ["kolfe-leather-jacket", "legehar-heavyweight-hoodie", "guna-mock-neck-knit", "mojo-leather-jacket"];

/** The photo tile that stands for each department on the homepage, and the cut-out used in the phone menu. */
export const DEPARTMENTS = [
  { key: "women", label: "Women", href: "/women", image: "/demo/products/kolfe-leather-jacket-1.webp", cutout: "/demo/cutouts/guna-mock-neck-knit.webp" },
  { key: "men", label: "Men", href: "/men", image: "/demo/products/sululta-heavyweight-hoodie-1.webp", cutout: "/demo/cutouts/legehar-heavyweight-hoodie.webp" },
  { key: "accessories", label: "Accessories", href: "/accessories", image: "/demo/products/dinsho-penny-loafer-1.webp", cutout: "/demo/cutouts/awash-structured-tote.webp" },
] as const;
