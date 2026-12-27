"use client";

import Image from "next/image";
import Link from "next/link";
import { Sheet, SheetContent, SheetTitle } from "@/components/kit/sheet";
import { ButtonLink } from "@/components/ui/button";
import { Price } from "@/components/ui/misc";
import { sizeText } from "@/lib/format";
import type { CartSummary } from "@/server/cart";
import { QuantityControl, RemoveLine } from "./bag-line";

/** The bag, opened over the page so shoppers keep their place. */
export function BagSheet({ bag, open, message, onClose }: { bag: CartSummary; open: boolean; message: string | null; onClose: () => void }) {
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right">
        <div className="flex h-[4.25rem] shrink-0 items-center px-5">
          <SheetTitle>
            Your bag <span className="tabular-nums">({bag.itemCount})</span>
          </SheetTitle>
        </div>
        {message && (
          <p role="status" className="mx-5 mb-3 rounded-2xl bg-success-soft px-4 py-3 font-semibold text-success">
            {message}
          </p>
        )}

        {bag.lines.length === 0 ? (
          <div className="flex flex-1 flex-col justify-center gap-6 px-5 pb-20">
            <p className="display display-l">Nothing in here yet.</p>
            <div className="flex flex-col gap-3">
              <ButtonLink href="/#mixer" size="lg" onClick={onClose}>
                Build an outfit
              </ButtonLink>
              <ButtonLink href="/new" size="lg" variant="outline" onClick={onClose}>
                See what&apos;s new
              </ButtonLink>
            </div>
          </div>
        ) : (
          <>
            <ul className="flex-1 overflow-y-auto overscroll-contain px-5">
              {bag.lines.map((l) => (
                <li key={l.id} className="flex gap-4 border-t border-line py-4 first:border-t-0">
                  <Link href={`/products/${l.slug}`} onClick={onClose} tabIndex={-1} aria-hidden="true" className="relative h-28 w-21 shrink-0 overflow-hidden rounded-xl bg-stone">
                    {l.image && <Image src={l.image.url} alt="" fill sizes="84px" unoptimized={l.image.url.endsWith(".svg")} className="object-cover" />}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link href={`/products/${l.slug}`} onClick={onClose} className="font-semibold leading-tight hover:text-brand">
                      {l.name}
                    </Link>
                    <p className="text-[0.9375rem] text-ink-soft">
                      {l.color}, {sizeText(l.size)}
                    </p>
                    {l.issue && <p className="text-[0.9375rem] font-semibold text-danger">{l.issue}</p>}
                    <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                      <QuantityControl line={l} />
                      <Price cents={l.lineTotalCents} className="font-semibold" />
                    </div>
                    <RemoveLine line={l} />
                  </div>
                </li>
              ))}
            </ul>
            <div className="on-ink shrink-0 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <Price cents={bag.subtotalCents - bag.discountCents} className="display display-m block" />
                  <p className="mt-1.5 text-[0.9375rem] text-muted-foreground">Delivery is added at checkout</p>
                </div>
                <Link href="/cart" onClick={onClose} className="link-quiet py-2 font-semibold">
                  View bag
                </Link>
              </div>
              <ButtonLink href={bag.hasIssues ? "/cart" : "/checkout"} size="lg" className="mt-4 w-full" onClick={onClose}>
                {bag.hasIssues ? "Review your bag" : "Checkout"}
              </ButtonLink>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
