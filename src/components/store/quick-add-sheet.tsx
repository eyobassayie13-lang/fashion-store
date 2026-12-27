"use client";

import { Sheet, SheetContent, SheetTitle } from "@/components/kit/sheet";
import type { ProductCard } from "@/server/catalog";
import { OutfitPicker } from "./outfit-picker";

/** Pick a size from any product grid without leaving it. */
export function QuickAddSheet({ product, open, onClose }: { product: ProductCard | null; open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom">
        <div className="flex h-[4.25rem] shrink-0 items-center px-5">
          <SheetTitle>Choose a size</SheetTitle>
        </div>
        {product && <OutfitPicker key={product.id} pieces={[product]} />}
      </SheetContent>
    </Sheet>
  );
}
