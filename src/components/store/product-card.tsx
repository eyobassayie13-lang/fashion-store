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
        <Image src={src} alt={alt} fill sizes={sizes} loading={priority ? "eager" : "lazy"} unoptimized={src.endsWith(".svg")} className="object-cover" />
      ) : (
        <div className="grid h-full place-items-center">
          <span className="text-[0.75rem] text-muted">Image coming soon</span>
        </div>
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
            <div className="absolute inset-0 opacity-0 transition-opacity duration-500 ease-[var(--ease)] group-hover:opacity-100">
              <ProductImageFrame src={secondary.url} alt="" />
            </div>
          )}
        </div>
        <div className="mt-3 pr-9 text-[0.8125rem] leading-snug">
          <h3 className="text-ink">{product.name}</h3>
          <Price cents={product.priceCents} className="mt-0.5 block text-muted" />
          {(!product.inStock || product.colors.length > 1) && (
            <p className="mt-1.5 text-[0.75rem] text-muted">
              {!product.inStock ? "Sold out" : `${product.colors.length} colours`}
            </p>
          )}
        </div>
      </Link>
      <div
        className={`absolute right-0 top-0 transition-opacity duration-200 ${
          wishlisted ? "" : "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100"
        }`}
      >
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
    <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 xl:grid-cols-4 lg:gap-x-6 lg:gap-y-14">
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
    <ul className="rail -mx-5 flex scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0">
      {products.map((p) => (
        <li key={p.id} className="w-[62%] shrink-0 sm:w-[38%] md:w-auto">
          <ProductCard product={p} wishlisted={wishlist?.has(p.id)} back={back} />
        </li>
      ))}
    </ul>
  );
}
