import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { featuredProducts } from "@/server/catalog";
import { ProductGrid } from "@/components/store/product-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Saved items", robots: { index: false } };

export default async function WishlistPage() {
  const user = await requireUser("/wishlist");
  const saved = await prisma.wishlistItem.findMany({ where: { userId: user.id }, select: { productId: true }, orderBy: { createdAt: "desc" } });
  const ids = saved.map((s) => s.productId);
  const products = ids.length ? await featuredProducts({ id: { in: ids } }, 200) : [];
  products.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  return (
    <div className="mx-auto max-w-screen-2xl px-5 pt-8 lg:px-10">
      <h1 className="display text-4xl">Saved items</h1>
      <p className="mt-2 text-sm text-muted">
        {products.length} {products.length === 1 ? "item" : "items"}
      </p>
      <div className="mt-8">
        {products.length === 0 ? (
          <EmptyState title="Nothing saved yet" action={<ButtonLink href="/new">Discover new in</ButtonLink>}>
            Tap the heart on any piece to keep it here.
          </EmptyState>
        ) : (
          <ProductGrid products={products} wishlist={new Set(ids)} back="/wishlist" />
        )}
      </div>
    </div>
  );
}
