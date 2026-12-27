"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/account", label: "Profile" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/addresses", label: "Addresses" },
  { href: "/wishlist", label: "Saved items" },
];

export function AccountNav() {
  const path = usePathname();
  return (
    <ul className="rail flex scroll-px-5 gap-2 overflow-x-auto px-5 pb-5 lg:scroll-px-10 lg:px-10 lg:pb-8">
      {LINKS.map((l) => {
        const active = l.href === "/account" ? path === "/account" : path.startsWith(l.href);
        return (
          <li key={l.href} className="shrink-0">
            <Link
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={`grid h-11 place-items-center rounded-xl px-4 font-semibold ${active ? "bg-ink text-paper" : "bg-surface hover:text-brand"}`}
            >
              {l.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
