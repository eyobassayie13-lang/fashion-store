"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { addPieces } from "@/app/(store)/actions/cart";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/ui/misc";
import type { ProductCard } from "@/server/catalog";
import { useShop } from "./shop-provider";
import { onlyVariant, VariantPicker } from "./variant-picker";

export type Choices = Record<string, string | null>;

/** Sizes for several pieces and one button that adds them all. Used by the mixer, looks and product pages. */
export function OutfitPicker({
  pieces,
  choices: controlled,
  onChoices,
  onAdded,
}: {
  pieces: ProductCard[];
  /** Pass these to keep the chosen sizes outside, e.g. while the mixer swaps pieces. */
  choices?: Choices;
  onChoices?: (next: Choices) => void;
  /** Called once the pieces are in the bag, e.g. to close the sheet this sits in. */
  onAdded?: () => void;
}) {
  const shop = useShop();
  const [own, setOwn] = useState<Choices>({});
  const choices = controlled ?? own;
  const setChoices = onChoices ?? setOwn;
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const chosen = (p: ProductCard) => (p.id in choices ? choices[p.id] : onlyVariant(p.variants));
  const total = pieces.reduce((n, p) => n + p.priceCents, 0);

  function submit() {
    const missing = pieces.find((p) => !chosen(p));
    if (missing) {
      setError(`Choose a size for ${missing.name}.`);
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await addPieces(pieces.map((p) => chosen(p)!));
      if (!result.ok) {
        setError(result.message);
        return;
      }
      onAdded?.();
      shop.openBag(result.message);
    });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5">
        {pieces.map((p) => (
          <li key={p.id} className="flex gap-4 border-t border-line py-4 first:border-t-0">
            <span className="relative h-28 w-21 shrink-0 overflow-hidden rounded-xl bg-stone">
              {p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="84px" unoptimized={p.images[0].url.endsWith(".svg")} className="object-cover" />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="mb-2.5 flex items-baseline justify-between gap-3 leading-tight">
                <Link href={`/products/${p.slug}`} className="font-semibold hover:text-brand">
                  {p.name}
                </Link>
                <Price cents={p.priceCents} className="shrink-0" />
              </div>
              <VariantPicker
                label={p.name}
                variants={p.variants}
                value={chosen(p)}
                onChange={(v) => {
                  setError(null);
                  setChoices({ ...choices, [p.id]: v });
                }}
              />
            </div>
          </li>
        ))}
      </ul>
      <div className="on-ink shrink-0 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
        <p role="alert" className="font-semibold text-brand empty:hidden">
          {error}
        </p>
        <div className="mt-1 flex items-center justify-between gap-4">
          <div>
            <Price cents={total} className="display display-m block" />
            <p className="mt-1.5 text-[0.9375rem] text-muted-foreground">
              {pieces.length} {pieces.length === 1 ? "piece" : "pieces"}
            </p>
          </div>
          <Button size="lg" onClick={submit} disabled={pending}>
            {pending ? "Adding…" : pieces.length === 1 ? "Add to bag" : "Add all"}
          </Button>
        </div>
      </div>
    </div>
  );
}
