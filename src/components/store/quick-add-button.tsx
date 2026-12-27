"use client";

import { PlusIcon } from "@/components/ui/icons";
import type { ProductCard } from "@/server/catalog";
import { useShop } from "./shop-provider";

export function QuickAddButton({ product }: { product: ProductCard }) {
  const { openQuickAdd } = useShop();
  return (
    <button
      type="button"
      onClick={() => openQuickAdd(product)}
      aria-label={`Choose a size for ${product.name}`}
      className="grid size-11 place-items-center rounded-xl bg-ink text-paper transition-[scale] duration-200 hover:bg-ink-soft active:scale-94"
    >
      <PlusIcon size={22} strokeWidth={2.5} aria-hidden="true" />
    </button>
  );
}
