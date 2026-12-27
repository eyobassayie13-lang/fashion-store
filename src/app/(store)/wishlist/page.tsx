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
    <div>
      <header className="bg-fog px-5 pb-6 pt-5 lg:px-10 lg:pb-9 lg:pt-8">
        <h1 className="display display-xl">Saved items</h1>
        <p className="mt-3">
          {products.length} {products.length === 1 ? "piece" : "pieces"}
        </p>
      </header>
      <div>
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
