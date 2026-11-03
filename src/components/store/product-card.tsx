import Image from "next/image";
import Link from "next/link";
import type { ProductCard as Card } from "@/server/catalog";
import { Price } from "@/components/ui/misc";
import { WishlistButton } from "./wishlist-button";

export function ProductImageFrame({
  src,
  alt,
  priority,
  sizes = "(min-width:1280px) 22vw, (min-width:768px) 30vw, 48vw",
  className = "",
}: {
  src: string | null | undefined;
  alt: string;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  return (
    <div className={`relative aspect-[3/4] overflow-hidden bg-stone ${className}`}>
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} unoptimized className="object-cover" />
      ) : (
        <div className="grid h-full place-items-center text-xs uppercase tracking-widest text-muted">No image yet</div>
      )}
    </div>
  );
}

export function ProductCard({
  product,
  priority,
  wishlisted,
  back = "/",
}: {
  product: Card;
  priority?: boolean;
  wishlisted?: boolean;
  back?: string;
}) {
  const [primary, secondary] = product.images;
  return (
    <article className="group relative">
      <Link href={`/products/${product.slug}`} className="block" aria-label={`${product.name}, ${(product.priceCents / 100).toLocaleString("en-US")} birr`}>
        <div className="relative">
          <ProductImageFrame src={primary?.url} alt={primary?.alt || product.name} priority={priority} />
          {secondary && (
            <div className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              <ProductImageFrame src={secondary.url} alt="" />
            </div>
          )}
          <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1">
            {product.isNewArrival && (
              <span className="bg-paper/95 px-1.5 py-0.5 text-[0.62rem] font-semibold uppercase tracking-wider">New</span>
            )}
            {!product.inStock && (
              <span className="bg-ink/85 px-1.5 py-0.5 text-[0.62rem] font-semibold uppercase tracking-wider text-paper">Sold out</span>
            )}
          </div>
        </div>
        <div className="mt-3 space-y-1 pr-8">
          <h3 className="line-clamp-2 text-[0.85rem] leading-snug text-ink-soft">{product.name}</h3>
          <Price cents={product.priceCents} className="block text-[0.9rem] font-semibold" />
        </div>
      </Link>
      {product.colors.length > 1 && (
        <ul className="mt-2 flex items-center gap-1.5" aria-label={`${product.colors.length} colours`}>
          {product.colors.slice(0, 5).map((c) => (
            <li key={c.name} title={c.name} className="size-3 rounded-full border border-line" style={{ background: c.hex ?? "var(--stone)" }} />
          ))}
          {product.colors.length > 5 && <li className="text-[0.7rem] text-muted">+{product.colors.length - 5}</li>}
        </ul>
      )}
      <div className="absolute right-1.5 top-1.5">
        <WishlistButton productId={product.id} active={!!wishlisted} back={back} name={product.name} />
      </div>
    </article>
  );
}

export function ProductGrid({
  products,
  wishlist,
  back,
  priorityCount = 4,
}: {
  products: Card[];
  wishlist?: Set<string>;
  back?: string;
  priorityCount?: number;
}) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 xl:grid-cols-4 lg:gap-x-5">
      {products.map((p, i) => (
        <li key={p.id}>
          <ProductCard product={p} priority={i < priorityCount} wishlisted={wishlist?.has(p.id)} back={back} />
        </li>
      ))}
    </ul>
  );
}

/** Horizontal scroll on mobile, grid on desktop. */
export function ProductRail({ products, wishlist, back }: { products: Card[]; wishlist?: Set<string>; back?: string }) {
  return (
    <ul className="rail -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0">
      {products.map((p) => (
        <li key={p.id} className="w-[46%] shrink-0 sm:w-[31%] md:w-auto">
          <ProductCard product={p} wishlisted={wishlist?.has(p.id)} back={back} />
        </li>
      ))}
    </ul>
  );
}
