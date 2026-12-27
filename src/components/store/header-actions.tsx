"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import { BagIcon, SearchIcon } from "@/components/ui/icons";
import { useShop } from "./shop-provider";

const cls = "relative grid size-12 place-items-center rounded-xl hover:bg-stone";
const plain = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey);

/** Real links (they work without JavaScript and open in new tabs) that normally open a panel instead. */
export function HeaderSearch() {
  const { openSearch } = useShop();
  return (
    <Link
      href="/search"
      aria-label="Search"
      className={cls}
      onClick={(e) => {
        if (!plain(e)) return;
        e.preventDefault();
        openSearch();
      }}
    >
      <SearchIcon size={24} aria-hidden="true" />
    </Link>
  );
}

export function HeaderBag({ count }: { count: number }) {
  const { openBag } = useShop();
  return (
    <Link
      href="/cart"
      aria-label={`Bag, ${count} ${count === 1 ? "item" : "items"}`}
      className={cls}
      onClick={(e) => {
        if (!plain(e)) return;
        e.preventDefault();
        openBag();
      }}
    >
      <BagIcon size={24} aria-hidden="true" />
      {count > 0 && (
        <span key={count} className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[0.8125rem] font-bold leading-none text-paper tabular-nums">
          {count}
        </span>
      )}
    </Link>
  );
}
