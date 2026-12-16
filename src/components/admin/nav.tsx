"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const GROUPS: { label: string; links: { href: string; label: string }[] }[] = [
  { label: "", links: [{ href: "/admin", label: "Dashboard" }] },
  {
    label: "Sales",
    links: [
      { href: "/admin/orders", label: "Orders" },
      { href: "/admin/returns", label: "Returns" },
      { href: "/admin/discounts", label: "Discount codes" },
    ],
  },
  {
    label: "Catalogue",
    links: [
      { href: "/admin/products", label: "Products" },
      { href: "/admin/inventory", label: "Inventory" },
      { href: "/admin/categories", label: "Categories" },
      { href: "/admin/collections", label: "Collections" },
      { href: "/admin/reviews", label: "Reviews" },
    ],
  },
  {
    label: "Sourcing",
    links: [{ href: "/admin/suppliers", label: "Suppliers & agreements" }],
  },
  {
    label: "Store",
    links: [
      { href: "/admin/delivery", label: "Delivery zones" },
      { href: "/admin/pages", label: "Pages" },
      { href: "/admin/settings", label: "Settings" },
    ],
  },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="overflow-x-auto px-3 pb-3 lg:pb-24">
      <ul className="flex gap-1 lg:block lg:space-y-4">
        {GROUPS.map((g) => (
          <li key={g.label || "main"} className="lg:space-y-0.5">
            {g.label && <p className="hidden px-2 pb-1 text-[0.65rem] uppercase tracking-widest text-paper/40 lg:block">{g.label}</p>}
            <ul className="flex gap-1 lg:block lg:space-y-0.5">
              {g.links.map((l) => {
                const active = l.href === "/admin" ? path === "/admin" : path.startsWith(l.href);
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={active ? "page" : undefined}
                      className={`block whitespace-nowrap rounded px-2 py-1.5 text-sm ${active ? "bg-paper/15 text-paper" : "text-paper/70 hover:text-paper"}`}
                    >
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </nav>
  );
}
