import Image from "next/image";
import Link from "next/link";
import type { ProductCard as Card } from "@/server/catalog";
import { Price } from "@/components/ui/misc";
import { QuickAddButton } from "./quick-add-button";
import { WishlistButton } from "./wishlist-button";

export function ProductImageFrame({
  src,
  alt,
  priority,
  sizes = "(min-width:1024px) 25vw, 50vw",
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
        <div className="grid h-full place-items-center p-2 text-center text-ink-soft">Image coming soon</div>
      )}
    </div>
  );
}

/** Photo first, details underneath: name and price, then the colours. The photo carries the quick add. */
export function ProductCard({ product, priority, wishlisted, back = "/" }: { product: Card; priority?: boolean; wishlisted?: boolean; back?: string }) {
  const [primary, secondary] = product.images;
  return (
    <article className="group relative h-full">
      <Link
        href={`/products/${product.slug}`}
        className="block focus-visible:-outline-offset-3"
        aria-label={`${product.name}, ${(product.priceCents / 100).toLocaleString("en-US")} birr`}
      >
        <div className="relative">
          <ProductImageFrame src={primary?.url} alt={primary?.alt || product.name} priority={priority} />
          {secondary && (
            <div className="absolute inset-0 hidden opacity-0 transition-opacity duration-300 group-hover:opacity-100 [@media(hover:hover)]:block">
              <ProductImageFrame src={secondary.url} alt="" className="h-full aspect-auto" />
            </div>
          )}
          {(!product.inStock || product.isNewArrival) && (
            <span className="absolute left-2 top-2 rounded-lg bg-ink px-2 py-1 text-[0.8125rem] font-semibold leading-none text-paper lg:left-3 lg:top-3">
              {product.inStock ? "New" : "Sold out"}
            </span>
          )}
        </div>
        <div className="px-3 pb-6 pt-3 leading-snug lg:px-4">
          <div className="flex flex-col gap-x-4 sm:flex-row sm:items-baseline sm:justify-between">
            <h3 className="font-semibold">{product.name}</h3>
            <Price cents={product.priceCents} className="shrink-0" />
          </div>
          <Swatches colors={product.colors} />
        </div>
      </Link>
      {/* Same shape as the photo, so the button sits in its corner whatever the text below does. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-[3/4]">
        <div className="pointer-events-auto absolute right-0 top-0">
          <WishlistButton productId={product.id} active={!!wishlisted} back={back} name={product.name} />
        </div>
        {product.inStock && (
          <div className="pointer-events-auto absolute bottom-2 right-2 lg:bottom-3 lg:right-3">
            <QuickAddButton product={product} />
          </div>
        )}
      </div>
    </article>
  );
}

/** One colour is named; several are shown as chips. */
function Swatches({ colors }: { colors: Card["colors"] }) {
  if (colors.length < 2) return <p className="mt-0.5 text-muted-foreground">{colors[0]?.name}</p>;
  return (
    <ul className="mt-2 flex gap-1.5" aria-label="Colours">
      {colors.map((c) => (
        <li key={c.name} title={c.name} className="size-4 border border-ink/25" style={{ background: c.hex ?? "var(--stone)" }}>
          <span className="sr-only">{c.name}</span>
        </li>
      ))}
    </ul>
  );
}

export function ProductGrid({ products, wishlist, back, priorityCount = 4 }: { products: Card[]; wishlist?: Set<string>; back?: string; priorityCount?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-0.5 md:grid-cols-3 xl:grid-cols-4">
      {products.map((p, i) => (
        <li key={p.id}>
          <ProductCard product={p} priority={i < priorityCount} wishlisted={wishlist?.has(p.id)} back={back} />
        </li>
      ))}
    </ul>
  );
}

/** One row that swipes sideways, edge to edge. */
export function ProductRail({ products, wishlist, back }: { products: Card[]; wishlist?: Set<string>; back?: string }) {
  return (
    <ul className="rail flex gap-0.5 overflow-x-auto">
      {products.map((p) => (
        <li key={p.id} className="w-[62%] shrink-0 sm:w-[36%] lg:w-[23.5%]">
          <ProductCard product={p} wishlisted={wishlist?.has(p.id)} back={back} />
        </li>
      ))}
    </ul>
  );
}
