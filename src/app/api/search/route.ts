import { listProducts } from "@/server/catalog";

/** Results while typing in the search panel. Public catalogue data only (same fields as product cards). */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.trim().slice(0, 100) ?? "";
  if (q.length < 2) return Response.json({ total: 0, products: [] });
  const { products, total } = await listProducts({ q });
  return Response.json({
    total,
    products: products.slice(0, 6).map((p) => ({ slug: p.slug, name: p.name, priceCents: p.priceCents, category: p.category, image: p.images[0]?.url ?? null })),
  });
}
