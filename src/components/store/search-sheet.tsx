"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/kit/sheet";
import { SearchIcon } from "@/components/ui/icons";
import { Price } from "@/components/ui/misc";

type Hit = { slug: string; name: string; priceCents: number; category: string; image: string | null };
type Result = { q: string; total: number; products: Hit[]; failed?: boolean };
const IDEAS = ["Linen", "Coat", "Dress", "Loafer", "Knit", "Bag"];

/** Search that answers while you type. Enter opens the full results page, which also works on its own. */
export function SearchSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const term = q.trim();

  useEffect(() => {
    if (term.length < 2) return;
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: abort.signal });
        if (!res.ok) throw new Error(String(res.status));
        setResult({ q: term, ...(await res.json()) });
      } catch {
        if (!abort.signal.aborted) setResult({ q: term, total: 0, products: [], failed: true });
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [term]);

  const shown = term.length >= 2 ? result : null;

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="top" initialFocus={input}>
        <div className="mx-auto flex max-h-dvh w-full max-w-3xl flex-col px-5 pb-6 pt-4">
          <SheetTitle className="flex h-11 items-center">Search</SheetTitle>
          <form action="/search" role="search" className="relative mt-3 shrink-0" onSubmit={onClose}>
            <label htmlFor="quick-search" className="sr-only">
              Search products
            </label>
            <SearchIcon size={24} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              ref={input}
              id="quick-search"
              name="q"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              autoComplete="off"
              enterKeyHint="search"
              placeholder="Try linen or loafer"
              className="h-15 w-full rounded-2xl bg-mist pl-13 pr-4 text-xl font-semibold placeholder:font-medium placeholder:text-ink-soft"
            />
          </form>
          <div className="mt-4 min-h-40 overflow-y-auto overscroll-contain">
            {!shown && term.length < 2 && (
              <ul className="flex flex-wrap gap-2" aria-label="Search ideas">
                {IDEAS.map((w) => (
                  <li key={w}>
                    <button type="button" onClick={() => setQ(w)} className="h-11 rounded-xl bg-stone px-4 font-semibold hover:bg-line">
                      {w}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p role="status" className="text-ink-soft empty:hidden">
              {shown?.failed
                ? "Search did not load. Press Enter to try the full results page."
                : shown && shown.total === 0
                  ? `Nothing found for “${shown.q}”. Try a broader word such as “shirt”.`
                  : ""}
            </p>
            {shown && shown.products.length > 0 && (
              <>
                <ul className="grid gap-x-6 sm:grid-cols-2">
                  {shown.products.map((p) => (
                    <li key={p.slug}>
                      <Link href={`/products/${p.slug}`} onClick={onClose} className="flex items-center gap-4 rounded-2xl p-2 hover:bg-stone">
                        <span className="relative h-20 w-15 shrink-0 overflow-hidden rounded-xl bg-stone">
                          {p.image && <Image src={p.image} alt="" fill sizes="60px" unoptimized={p.image.endsWith(".svg")} className="object-cover" />}
                        </span>
                        <span className="min-w-0 leading-tight">
                          <span className="block font-semibold">{p.name}</span>
                          <Price cents={p.priceCents} className="mt-1 block text-ink-soft" />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {shown.total > shown.products.length && (
                  <Link href={`/search?q=${encodeURIComponent(shown.q)}`} onClick={onClose} className="link-quiet mt-3 inline-block py-2 font-semibold">
                    See all {shown.total} results
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
