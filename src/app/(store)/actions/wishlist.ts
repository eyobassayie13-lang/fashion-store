"use server";

import { onSale } from "@/server/visibility";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { safeRedirectPath } from "@/lib/safe-redirect";

/** Adds or removes a product from the signed-in customer's wishlist. */
export async function toggleWishlist(formData: FormData): Promise<void> {
  const productId = String(formData.get("productId") ?? "");
  const back = String(formData.get("back") ?? "/");
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(safeRedirectPath(back, "/"))}`);

  const product = await prisma.product.findFirst({ where: { id: productId, ...onSale() }, select: { id: true } });
  if (!product) return;

  // The user id always comes from the session, never from the form.
  const existing = await prisma.wishlistItem.findUnique({ where: { userId_productId: { userId: user.id, productId } } });
  if (existing) await prisma.wishlistItem.delete({ where: { id: existing.id } });
  else await prisma.wishlistItem.create({ data: { userId: user.id, productId } });
  revalidatePath("/", "layout");
}
