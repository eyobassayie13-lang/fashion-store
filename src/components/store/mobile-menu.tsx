"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Navigation } from "@/server/catalog";
import { CloseIcon, MenuIcon } from "@/components/ui/icons";

/** Mobile navigation drawer with Women / Men tabs. Uses the native <dialog> for focus trapping and Esc. */
type Tab = "women" | "men" | "accessories";

export function MobileMenu({ nav, signedIn, demo = false }: { nav: Navigation; signedIn: boolean; demo?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<Tab>("women");
  const pathname = usePathname();

  useEffect(() => {
    ref.current?.close();
  }, [pathname]);

  const tabs: Tab[] = nav.accessories.length ? ["women", "men", "accessories"] : ["women", "men"];
  const categories = nav[tab];
  const base = `/${tab}`;

  return (
    <>
      <button
        type="button"
        aria-label="Open menu"
        onClick={() => ref.current?.showModal()}
        className="grid size-10 place-items-center hover:text-accent lg:hidden"
      >
        <MenuIcon />
      </button>
      <dialog
        ref={ref}
        aria-label="Menu"
        className="m-0 h-dvh max-h-none w-[min(24rem,88vw)] max-w-none bg-paper p-0 text-ink"
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close();
        }}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div role="tablist" aria-label="Shop by" className="flex gap-1">
              {tabs.map((t) => (
                <button
                  key={t}
                  role="tab"
                  type="button"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className={`eyebrow px-2.5 py-2 ${tab === t ? "border-b border-ink" : "text-muted"}`}
                >
                  {t}
                </button>
              ))}
            </div>
            <button type="button" aria-label="Close menu" onClick={() => ref.current?.close()} className="grid size-10 place-items-center">
              <CloseIcon />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-4 py-4" aria-label="Mobile">
            <ul className="divide-y divide-line">
              <li>
                <Link href={`${base}?new=1`} className="flex py-3.5 text-[0.95rem]">
                  New arrivals
                </Link>
              </li>
              <li>
                <Link href={base} className="flex py-3.5 text-[0.95rem]">
                  Shop all {tab}
                </Link>
              </li>
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link href={`${base}/${c.slug}`} className="flex py-3.5 text-[0.95rem]">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
            <ul className="mt-6 divide-y divide-line border-t border-line">
              <li>
                <Link href="/new" className="flex py-3.5 text-[0.95rem]">
                  New in
                </Link>
              </li>
              {demo && (
                <li>
                  <Link href="/demo" className="flex py-3.5 text-[0.95rem] text-accent">
                    About this demo
                  </Link>
                </li>
              )}
            </ul>
            {nav.collections.length > 0 && (
              <>
                <p className="eyebrow mb-2 mt-8 text-muted">Collections</p>
                <ul className="divide-y divide-line">
                  {nav.collections.map((c) => (
                    <li key={c.slug}>
                      <Link href={`/collections/${c.slug}`} className="flex py-3.5 text-[0.95rem]">
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </nav>
          <div className="grid grid-cols-2 gap-px border-t border-line bg-line text-sm">
            <Link href={signedIn ? "/account" : "/login"} className="bg-paper px-4 py-4">
              {signedIn ? "My account" : "Sign in"}
            </Link>
            <Link href="/account/orders" className="bg-paper px-4 py-4">
              My orders
            </Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
