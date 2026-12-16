import "server-only";
import { prisma } from "@/lib/db";
import { publicationProblems } from "@/server/publication";

/** Reasons a product cannot be shown in the shop yet (empty = publishable). */
export async function problemsFor(productId: string): Promise<string[]> {
  const p = await prisma.product.findUniqueOrThrow({
    where: { id: productId },
    include: {
      supplier: { select: { isActive: true } },
      agreement: true,
      _count: { select: { images: true, variants: { where: { isActive: true } } } },
    },
  });
  return publicationProblems({
    name: p.name,
    description: p.description,
    priceCents: p.priceCents,
    categoryId: p.categoryId,
    material: p.material,
    careInstructions: p.careInstructions,
    imageCount: p._count.images,
    activeVariantCount: p._count.variants,
    source: p.source,
    supplier: p.supplier,
    agreement: p.agreement,
    supplierId: p.supplierId,
    unitCostCents: p.unitCostCents,
  });
}

