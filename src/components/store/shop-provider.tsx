"use client";

import { createContext, useCallback, startTransition, useContext, useMemo, useState, type ReactNode } from "react";
import type { CartSummary } from "@/server/cart";
import type { ProductCard } from "@/server/catalog";
import { BagSheet } from "./bag-sheet";
import { QuickAddSheet } from "./quick-add-sheet";
import { SearchSheet } from "./search-sheet";

type Shop = {
  openBag: (message?: string) => void;
  openQuickAdd: (product: ProductCard) => void;
  openSearch: () => void;
};
const ShopContext = createContext<Shop | null>(null);

export function useShop(): Shop {
  const shop = useContext(ShopContext);
  if (!shop) throw new Error("useShop must be used inside ShopProvider");
  return shop;
}

/**
 * The parts of the shop that open over any page: bag, quick add and search. Only one is open at a time.
 * The bag comes from the server layout, so it is always the real one; adding a piece refreshes it.
 */
export function ShopProvider({ bag, children }: { bag: CartSummary; children: ReactNode }) {
  const [open, setOpen] = useState<"bag" | "quick-add" | "search" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [product, setProduct] = useState<ProductCard | null>(null);
  const close = useCallback(() => setOpen(null), []);

  const shop = useMemo<Shop>(
    () => ({
      openBag: (m) => {
        // A transition, so after adding a piece the bag appears together with its new contents, never before them.
        startTransition(() => {
          setMessage(m ?? null);
          setOpen("bag");
        });
      },
      openQuickAdd: (p) => {
        setProduct(p);
        setOpen("quick-add");
      },
      openSearch: () => setOpen("search"),
    }),
    [],
  );

  return (
    <ShopContext.Provider value={shop}>
      {children}
      <BagSheet bag={bag} open={open === "bag"} message={message} onClose={close} />
      <QuickAddSheet product={product} open={open === "quick-add"} onClose={close} />
      <SearchSheet open={open === "search"} onClose={close} />
    </ShopContext.Provider>
  );
}
