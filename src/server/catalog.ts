import { onSale } from "@/server/visibility";
import "server-only";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { MIXER, type Cutout } from "@/config/mixer";
import { compareSizes, MEASUREMENT_FIELDS } from "@/lib/sizes";

/**
 * Storefront queries. Every query uses an explicit `select` so that internal fields
 * (source, supplier, agreement, cost, internal notes) can never reach the browser.
 */

export const PAGE_SIZE = 24;

const cardSelect = {
  id: true,
  slug: true,
  name: true,
  priceCents: true,
  isNewArrival: true,
  createdAt: true,
  category: { select: { name: true, slug: true } },
  images: { select: { url: true, alt: true }, orderBy: { position: "asc" }, take: 2 },
  variants: {
    where: { isActive: true },
    select: { id: true, color: true, colorHex: true, size: true, stockQuantity: true, reservedQuantity: true },
    // The photographed colour comes first, so pickers start on what the picture shows.
    orderBy: { sortOrder: "asc" },
  },
} satisfies Prisma.ProductSelect;

type CardRow = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

export type ProductCard = {
  id: string;
  slug: string;
  name: string;
  priceCents: number;
  isNewArrival: boolean;
  category: string;
  images: { url: string; alt: string }[];
  colors: { name: string; hex: string | null }[];
  sizes: string[];
  inStock: boolean;
  /** For choosing a size without opening the product page. */
  variants: PieceVariant[];
};

/** One size and colour a shopper can pick. Stock levels stay on the server; only yes or no is sent. */
export type PieceVariant = { id: string; size: string; color: string; hex: string | null; available: boolean };

function toPieceVariants(rows: CardRow["variants"]): PieceVariant[] {
  return rows
    .map((v) => ({ id: v.id, size: v.size, color: v.color, hex: v.colorHex, available: v.stockQuantity > v.reservedQuantity }))
    .sort((a, b) => compareSizes(a.size, b.size));
}

function toCard(p: CardRow): ProductCard {
  const colors = new Map<string, string | null>();
  const sizes = new Set<string>();
  let inStock = false;
  for (const v of p.variants) {
    if (!colors.has(v.color)) colors.set(v.color, v.colorHex);
    const avail = v.stockQuantity - v.reservedQuantity;
    if (avail > 0) {
      inStock = true;
      sizes.add(v.size);
    }
  }
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    priceCents: p.priceCents,
    isNewArrival: p.isNewArrival,
    category: p.category.name,
    images: p.images,
    colors: [...colors].map(([name, hex]) => ({ name, hex })),
    sizes: [...sizes].sort(compareSizes),
    inStock,
    variants: toPieceVariants(p.variants),
  };
}

/** Categories that make up the Accessories department (bags, shoes, small leather goods, watches…). */
export const ACCESSORY_CATEGORIES = ["bags", "shoes", "accessories"];

export type CatalogFilters = {
  q?: string;
  gender?: "MEN" | "WOMEN";
  category?: string;
  /** Fixed department scope: only these category slugs. */
  categoryIn?: string[];
  /** Fixed department scope: never these category slugs (Women/Men list clothing; accessories have their own department). */
  categoryNotIn?: string[];
  collection?: string;
  sizes?: string[];
  colors?: string[];
  minCents?: number;
  maxCents?: number;
  inStock?: boolean;
  newArrivals?: boolean;
  sort?: "newest" | "price-asc" | "price-desc" | "popular";
  page?: number;
};

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}
function many(v: string | string[] | undefined): string[] {
  if (!v) return [];
  return (Array.isArray(v) ? v : [v]).flatMap((s) => s.split(",")).map((s) => s.trim()).filter(Boolean).slice(0, 20);
}

/** Parses URL search params into validated filters. Unknown values are ignored. */
export function parseFilters(sp: Record<string, string | string[] | undefined>): CatalogFilters {
  const birr = (v?: string) => {
    if (!v) return undefined;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : undefined;
  };
  const sort = first(sp.sort);
  const page = Number(first(sp.page) ?? "1");
  return {
    q: first(sp.q)?.trim().slice(0, 100) || undefined,
    category: first(sp.category) || undefined,
    collection: first(sp.collection) || undefined,
    sizes: many(sp.size),
    colors: many(sp.color),
    minCents: birr(first(sp.min)),
    maxCents: birr(first(sp.max)),
    inStock: first(sp.availability) === "in-stock",
    newArrivals: first(sp.new) === "1",
    sort: sort === "price-asc" || sort === "price-desc" || sort === "popular" ? sort : "newest",
    page: Number.isInteger(page) && page > 0 ? Math.min(page, 500) : 1,
  };
}

function buildWhere(f: CatalogFilters): Prisma.ProductWhereInput {
  const and: Prisma.ProductWhereInput[] = [{ ...onSale() }];
  if (f.gender) and.push({ gender: { in: [f.gender, "UNISEX"] } });
  if (f.category) and.push({ category: { slug: f.category } });
  if (f.categoryIn?.length) and.push({ category: { slug: { in: f.categoryIn } } });
  if (f.categoryNotIn?.length) and.push({ category: { slug: { notIn: f.categoryNotIn } } });
  if (f.collection) and.push({ collections: { some: { collection: { slug: f.collection, isActive: true } } } });
  if (f.newArrivals) and.push({ isNewArrival: true });
  if (f.minCents != null) and.push({ priceCents: { gte: f.minCents } });
  if (f.maxCents != null) and.push({ priceCents: { lte: f.maxCents } });
  if (f.q) {
    const words = f.q.split(/\s+/).filter(Boolean).slice(0, 6);
    for (const w of words) {
      and.push({
        OR: [
          { name: { contains: w, mode: "insensitive" } },
          { description: { contains: w, mode: "insensitive" } },
          { material: { contains: w, mode: "insensitive" } },
          { category: { name: { contains: w, mode: "insensitive" } } },
          { variants: { some: { color: { contains: w, mode: "insensitive" }, isActive: true } } },
        ],
      });
    }
  }
  // Size, colour and availability must all hold for the SAME variant.
  if (f.sizes?.length || f.colors?.length || f.inStock) {
    const v: Prisma.ProductVariantWhereInput = { isActive: true };
    if (f.sizes?.length) v.size = { in: f.sizes };
    if (f.colors?.length) v.color = { in: f.colors, mode: "insensitive" };
    if (f.inStock) v.stockQuantity = { gt: prisma.productVariant.fields.reservedQuantity };
    and.push({ variants: { some: v } });
  }
  return { AND: and };
}

function orderBy(sort: CatalogFilters["sort"]): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "price-asc":
      return [{ priceCents: "asc" }, { id: "asc" }];
    case "price-desc":
      return [{ priceCents: "desc" }, { id: "asc" }];
    case "popular":
      return [{ salesCount: "desc" }, { publishedAt: "desc" }, { id: "asc" }];
    default:
      return [{ publishedAt: "desc" }, { createdAt: "desc" }, { id: "asc" }];
  }
}

export async function listProducts(f: CatalogFilters) {
  const where = buildWhere(f);
  const page = f.page ?? 1;
  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: cardSelect,
      orderBy: orderBy(f.sort),
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.product.count({ where }),
  ]);
  return { products: rows.map(toCard), total, page, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** Sizes, colours and categories present in a scope, for building the filter UI from real data. */
export async function facetsFor(scope: Pick<CatalogFilters, "gender" | "category" | "categoryIn" | "categoryNotIn" | "collection" | "newArrivals" | "q">) {
  const where = buildWhere(scope);
  const variants = await prisma.productVariant.findMany({
    where: { isActive: true, product: where },
    select: { size: true, color: true, colorHex: true },
    distinct: ["size", "color"],
  });
  const sizes = [...new Set(variants.map((v) => v.size))].sort(compareSizes);
  const colorMap = new Map<string, string | null>();
  for (const v of variants) if (!colorMap.has(v.color)) colorMap.set(v.color, v.colorHex);
  const categories = await prisma.category.findMany({
    where: { products: { some: where } },
    select: { name: true, slug: true, _count: { select: { products: { where } } } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  const price = await prisma.product.aggregate({ where, _min: { priceCents: true }, _max: { priceCents: true } });
  return {
    sizes,
    colors: [...colorMap].map(([name, hex]) => ({ name, hex })).sort((a, b) => a.name.localeCompare(b.name)),
    categories: categories.map((c) => ({ name: c.name, slug: c.slug, count: c._count.products })),
    minPriceCents: price._min.priceCents ?? 0,
    maxPriceCents: price._max.priceCents ?? 0,
  };
}

export async function featuredProducts(where: Prisma.ProductWhereInput, take = 8, sort: CatalogFilters["sort"] = "newest") {
  const rows = await prisma.product.findMany({
    where: { AND: [onSale(), where] },
    select: cardSelect,
    orderBy: orderBy(sort),
    take,
  });
  return rows.map(toCard);
}

export async function getProductPage(slug: string) {
  const p = await prisma.product.findFirst({
    where: { slug, ...onSale() },
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      priceCents: true,
      gender: true,
      material: true,
      careInstructions: true,
      fitDescription: true,
      isNewArrival: true,
      isSample: true,
      seoTitle: true,
      seoDescription: true,
      category: { select: { name: true, slug: true, measurementFields: true } },
      images: { select: { url: true, alt: true }, orderBy: { position: "asc" } },
      variants: {
        where: { isActive: true },
        select: {
          id: true,
          size: true,
          color: true,
          colorHex: true,
          stockQuantity: true,
          reservedQuantity: true,
          lowStockThreshold: true,
        },
        orderBy: [{ sortOrder: "asc" }],
      },
      measurements: {
        select: {
          size: true,
          chestCm: true,
          waistCm: true,
          hipCm: true,
          shoulderCm: true,
          lengthCm: true,
          sleeveCm: true,
          inseamCm: true,
        },
      },
    },
  });
  if (!p) return null;

  const variants = p.variants
    .map((v) => {
      const availableQty = Math.max(0, v.stockQuantity - v.reservedQuantity);
      return {
        id: v.id,
        size: v.size,
        color: v.color,
        colorHex: v.colorHex,
        available: availableQty,
        lowStock: availableQty > 0 && availableQty <= v.lowStockThreshold,
      };
    })
    .sort((a, b) => compareSizes(a.size, b.size));

  // Only measurement columns that apply to the category AND have at least one recorded value.
  const applicable = MEASUREMENT_FIELDS.filter((f) =>
    p.category.measurementFields.length ? p.category.measurementFields.includes(f.key) : true,
  );
  const rows = p.measurements.slice().sort((a, b) => compareSizes(a.size, b.size));
  const columns = applicable.filter((f) => rows.some((r) => r[f.column] != null));
  const measurementTable = columns.length
    ? {
        columns: columns.map((c) => ({ key: c.key, label: c.label })),
        rows: rows.map((r) => ({ size: r.size, values: columns.map((c) => r[c.column]) })),
      }
    : null;

  const [relations, reviews, ratingAgg] = await Promise.all([
    prisma.productRelation.findMany({
      where: { productId: p.id, related: { ...onSale() } },
      select: { kind: true, related: { select: cardSelect } },
      orderBy: { position: "asc" },
    }),
    prisma.review.findMany({
      where: { productId: p.id, status: "APPROVED" },
      select: { id: true, rating: true, title: true, body: true, sizeWorn: true, createdAt: true, user: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.review.aggregate({ where: { productId: p.id, status: "APPROVED" }, _avg: { rating: true }, _count: true }),
  ]);

  let related = relations.filter((r) => r.kind === "RELATED").map((r) => toCard(r.related));
  const outfit = relations.filter((r) => r.kind === "OUTFIT").map((r) => toCard(r.related));
  if (related.length < 4) {
    // Fall back to same-category products so the section is never empty-but-shown.
    const exclude = [p.id, ...related.map((r) => r.id)];
    const more = await featuredProducts(
      { id: { notIn: exclude }, category: { slug: p.category.slug }, gender: { in: [p.gender, "UNISEX"] } },
      4 - related.length,
      "popular",
    );
    related = [...related, ...more];
  }

  const { measurements: _m, variants: _v, ...rest } = p;
  return {
    ...rest,
    variants,
    measurementTable,
    related,
    outfit,
    reviews: reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      body: r.body,
      sizeWorn: r.sizeWorn,
      createdAt: r.createdAt,
      author: shortName(r.user.name),
    })),
    rating: ratingAgg._count ? { average: ratingAgg._avg.rating ?? 0, count: ratingAgg._count } : null,
  };
}
export type ProductPageData = NonNullable<Awaited<ReturnType<typeof getProductPage>>>;

/** "Abebe Kebede" → "Abebe K." to protect reviewers' privacy. */
function shortName(name: string): string {
  const [firstName, last] = name.trim().split(/\s+/);
  return last ? `${firstName} ${last[0]}.` : firstName;
}

export async function getNavigation() {
  const [categories, collections] = await Promise.all([
    prisma.category.findMany({
      where: { products: { some: { ...onSale() } } },
      select: {
        name: true,
        slug: true,
        products: { where: { ...onSale() }, select: { gender: true }, distinct: ["gender"] },
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.collection.findMany({
      where: { isActive: true, products: { some: { product: { ...onSale() } } } },
      select: { name: true, slug: true, isFeatured: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
  ]);
  const forGender = (g: "MEN" | "WOMEN") =>
    categories
      .filter((c) => !ACCESSORY_CATEGORIES.includes(c.slug) && c.products.some((p) => p.gender === g || p.gender === "UNISEX"))
      .map((c) => ({ name: c.name, slug: c.slug }));
  const accessories = categories.filter((c) => ACCESSORY_CATEGORIES.includes(c.slug)).map((c) => ({ name: c.name, slug: c.slug }));
  return { men: forGender("MEN"), women: forGender("WOMEN"), accessories, collections };
}
export type Navigation = Awaited<ReturnType<typeof getNavigation>>;

/** Pieces the team chose to be worn with a product. */
export async function getOutfit(productId: string): Promise<ProductCard[]> {
  const rels = await prisma.productRelation.findMany({
    where: { productId, kind: "OUTFIT", related: { ...onSale() } },
    orderBy: { position: "asc" },
    select: { related: { select: cardSelect } },
  });
  return rels.map((r) => toCard(r.related));
}

/** Ready-made outfits: a main piece plus everything the team paired with it, in the order given. */
export async function getLooks(slugs: string[]) {
  const rows = await prisma.product.findMany({
    where: { AND: [onSale(), { slug: { in: slugs } }] },
    select: {
      ...cardSelect,
      relations: { where: { kind: "OUTFIT", related: { ...onSale() } }, orderBy: { position: "asc" }, select: { related: { select: cardSelect } } },
    },
  });
  return rows
    .map((r) => ({ main: toCard(r), pieces: [toCard(r), ...r.relations.map((x) => toCard(x.related))] }))
    .filter((l) => l.pieces.length > 1 && l.pieces.every((p) => p.inStock))
    .sort((a, b) => slugs.indexOf(a.main.slug) - slugs.indexOf(b.main.slug));
}

/** The homepage mixer: only pieces that are on sale, in stock and have a cut-out picture. */
export async function getMixer(): Promise<MixerRow[]> {
  const slugs = MIXER.flatMap((r) => r.pieces.map((p) => p.slug));
  const rows = await prisma.product.findMany({ where: { AND: [onSale(), { slug: { in: slugs } }] }, select: { ...cardSelect, gender: true } });
  const bySlug = new Map(rows.map((r) => [r.slug, { ...toCard(r), gender: r.gender }]));
  return MIXER.map(({ key, label, pieces }) => ({
    key,
    label,
    pieces: pieces.flatMap((c) => {
      const card = bySlug.get(c.slug);
      return card?.inStock ? [{ ...card, cutout: c }] : [];
    }),
  }));
}
export type MixerRow = Omit<(typeof MIXER)[number], "pieces"> & { pieces: MixerPiece[] };
export type MixerPiece = ProductCard & { gender: string; cutout: Cutout };
