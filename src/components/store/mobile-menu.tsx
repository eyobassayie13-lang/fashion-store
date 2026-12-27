"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/kit/sheet";
import { MenuIcon } from "@/components/ui/icons";
import { DEPARTMENTS } from "@/config/mixer";
import type { Navigation } from "@/server/catalog";

/** Phone menu: the three department strips, each with its categories one tap away, then everything else. */
export function MobileMenu({ nav, signedIn, demo = false }: { nav: Navigation; signedIn: boolean; demo?: boolean }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const more = [
    ["New in", "/new"],
    ...(nav.collections.length ? [["Collections", "/collections"]] : []),
    ["Saved", "/wishlist"],
    [signedIn ? "My account" : "Sign in", signedIn ? "/account" : "/login"],
    ["My orders", "/account/orders"],
    ["Delivery", "/pages/shipping"],
    ...(demo ? [["About this demo", "/demo"]] : []),
  ];
  return (
    <>
      <button type="button" aria-label="Open menu" onClick={() => setOpen(true)} className="grid size-12 place-items-center rounded-xl hover:bg-stone lg:hidden">
        <MenuIcon size={26} aria-hidden="true" />
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left">
          <div className="flex h-15 shrink-0 items-center px-5">
            <SheetTitle>Menu</SheetTitle>
          </div>
          <nav aria-label="Menu" className="flex-1 overflow-y-auto overscroll-contain">
            {DEPARTMENTS.filter((d) => nav[d.key].length > 0).map((d) => (
              <div key={d.key} className="relative overflow-hidden border-b-2 border-paper bg-mist">
                <Image src={d.cutout} alt="" width={577} height={760} sizes="10rem" className="pointer-events-none absolute right-2 top-2 h-52 w-auto" />
                <Link href={d.href} onClick={close} className="display relative block px-5 pb-10 pt-5 text-[2.625rem]">
                  {d.label}
                </Link>
                <ul className="rail relative flex scroll-px-5 gap-2 overflow-x-auto px-5 pb-4">
                  {nav[d.key].map((c) => (
                    <li key={c.slug} className="shrink-0">
                      <Link href={`${d.href}/${c.slug}`} onClick={close} className="grid h-11 place-items-center rounded-xl bg-surface px-3.5 font-semibold">
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <ul className="grid grid-cols-2 gap-x-4 px-5 py-4 text-lg font-semibold">
              {more.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} onClick={close} className="block py-2.5">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </SheetContent>
      </Sheet>
    </>
  );
}
