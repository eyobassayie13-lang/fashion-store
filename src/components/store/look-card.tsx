"use client";

import Image from "next/image";
import { useState } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/kit/sheet";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/ui/misc";
import type { ProductCard } from "@/server/catalog";
import { OutfitPicker } from "./outfit-picker";

/** A ready-made outfit: the main photo, everything worn with it, and one total. */
export function LookCard({ main, pieces }: { main: ProductCard; pieces: ProductCard[] }) {
  const [open, setOpen] = useState(false);
  const total = pieces.reduce((n, p) => n + p.priceCents, 0);
  return (
    <article className="flex h-full flex-col bg-mist">
      <div className="relative aspect-[3/4]">
        {main.images[0] && <Image src={main.images[0].url} alt={main.images[0].alt || main.name} fill sizes="(min-width:1024px) 25vw, 82vw" className="object-cover object-top" />}
        <ul className="absolute bottom-3 left-3 flex gap-2" aria-label={`Worn with ${main.name}`}>
          {pieces.slice(1).map((p) => (
            <li key={p.id} className="relative h-20 w-15 overflow-hidden rounded-xl bg-surface ring-3 ring-surface">
              {p.images[0] && <Image src={p.images[0].url} alt={p.name} fill sizes="60px" className="object-cover" />}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-1 flex-col justify-between gap-5 p-5">
        <div>
          <h3 className="display display-s">{main.name}</h3>
          <p className="mt-1.5">
            {pieces.length} pieces, <Price cents={total} className="font-semibold" />
          </p>
        </div>
        <Button size="lg" onClick={() => setOpen(true)}>
          Shop this outfit
        </Button>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom">
          <div className="flex h-[4.25rem] shrink-0 items-center px-5 pr-16">
            <SheetTitle>Choose your sizes</SheetTitle>
          </div>
          <OutfitPicker pieces={pieces} onAdded={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </article>
  );
}
