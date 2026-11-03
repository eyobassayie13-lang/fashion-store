"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { addToCart, type CartActionState } from "@/app/(store)/actions/cart";
import { ProductImageFrame } from "./product-card";
import { formatETB } from "@/lib/format";

export type OutfitProduct = {
  id: string;
  slug: string;
  name: string;
  priceCents: number;
  image: { url: string; alt: string } | null;
  variants: { id: string; label: string; available: number }[];
};

/** One piece of a "complete the look" set, added to the bag on its own. */
export function OutfitItem({ product }: { product: OutfitProduct }) {
  const [variantId, setVariantId] = useState("");
  const [state, action, pending] = useActionState<CartActionState, FormData>(addToCart, null);
  const anyAvailable = product.variants.some((v) => v.available > 0);
  return (
    <div className="flex gap-4 sm:block">
      <Link href={`/products/${product.slug}`} className="block w-28 shrink-0 sm:w-auto">
        <ProductImageFrame src={product.image?.url} alt={product.image?.alt || product.name} sizes="(min-width:640px) 22vw, 7rem" />
      </Link>
      <div className="min-w-0 flex-1 sm:mt-3">
        <Link href={`/products/${product.slug}`} className="line-clamp-2 text-sm text-ink-soft hover:underline">
          {product.name}
        </Link>
        <p className="mt-1 text-sm font-semibold">{formatETB(product.priceCents)}</p>
        <form action={action} className="mt-3 flex gap-2">
          <label className="sr-only" htmlFor={`outfit-${product.id}`}>
            Size for {product.name}
          </label>
          <select
            id={`outfit-${product.id}`}
            name="variantId"
            value={variantId}
            onChange={(e) => setVariantId(e.target.value)}
            required
            disabled={!anyAvailable}
            className="h-10 min-w-0 flex-1 border border-line bg-surface px-2 text-sm"
          >
            <option value="">{anyAvailable ? "Select size" : "Sold out"}</option>
            {product.variants.map((v) => (
              <option key={v.id} value={v.id} disabled={v.available === 0}>
                {v.label}
                {v.available === 0 ? " — sold out" : ""}
              </option>
            ))}
          </select>
          <button type="submit" disabled={!variantId || pending} className="h-10 bg-ink px-4 text-xs font-semibold uppercase tracking-wider text-paper disabled:opacity-40">
            {pending ? "…" : "Add"}
          </button>
        </form>
        {state && (
          <p role="status" className={`mt-2 text-xs ${state.ok ? "text-success" : "text-danger"}`}>
            {state.message}
          </p>
        )}
      </div>
    </div>
  );
}
