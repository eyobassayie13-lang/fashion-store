import "server-only";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

/** Product ids saved by the signed-in customer (empty set when signed out). */
export async function wishlistIds(): Promise<Set<string>> {
  const user = await getCurrentUser();
  if (!user) return new Set();
  const rows = await prisma.wishlistItem.findMany({ where: { userId: user.id }, select: { productId: true } });
  return new Set(rows.map((r) => r.productId));
}
