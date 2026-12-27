import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { brand } from "@/config/brand";
import { onSale } from "@/server/visibility";
import { isDemoMode } from "@/config/demo";

/** Built per request so it always matches what is actually on sale. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const base = brand.siteUrl.replace(/\/$/, "");
  // Demonstration stores are not indexed (see robots.ts).
  if (isDemoMode()) return [];
  const [products, collections, pages] = await Promise.all([
    prisma.product.findMany({ where: onSale(), select: { slug: true, updatedAt: true } }),
    prisma.collection.findMany({ where: { isActive: true, products: { some: { product: onSale() } } }, select: { slug: true } }),
    prisma.contentPage.findMany({ select: { slug: true, updatedAt: true } }),
  ]);
  return [
    ...["", "/women", "/men", "/new", "/collections"].map((p) => ({ url: `${base}${p}` })),
    ...collections.map((c) => ({ url: `${base}/collections/${c.slug}` })),
    ...products.map((p) => ({ url: `${base}/products/${p.slug}`, lastModified: p.updatedAt })),
    ...pages.map((p) => ({ url: `${base}/pages/${p.slug}`, lastModified: p.updatedAt })),
  ];
}
