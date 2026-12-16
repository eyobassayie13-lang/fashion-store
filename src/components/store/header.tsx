import Link from "next/link";
import { getNavigation } from "@/server/catalog";
import { getCurrentUser } from "@/lib/auth/session";
import { cartItemCount } from "@/server/cart";
import { getSettings } from "@/server/settings";
import { Wordmark } from "./wordmark";
import { MobileMenu } from "./mobile-menu";
import { BagIcon, HeartIcon, SearchIcon, UserIcon } from "@/components/ui/icons";

export async function Header() {
  const [nav, user, count, settings] = await Promise.all([getNavigation(), getCurrentUser(), cartItemCount(), getSettings()]);

  const service = [
    "Delivery across Addis Ababa",
    settings.cashOnDeliveryEnabled ? "Pay on delivery available" : null,
    settings.exchangesEnabled ? `Exchanges within ${settings.returnWindowDays} days` : null,
  ].filter(Boolean) as string[];

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
      <div className="bg-ink text-paper">
        <ul className="mx-auto flex h-8 max-w-screen-2xl items-center justify-center gap-6 overflow-hidden px-4 text-[0.7rem] tracking-wide">
          {service.map((s, i) => (
            <li key={s} className={i > 0 ? "hidden sm:block" : ""}>
              {s}
            </li>
          ))}
        </ul>
      </div>

      <div className="mx-auto grid h-16 max-w-screen-2xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 sm:px-4 lg:h-[4.5rem] lg:px-8">
        <div className="flex items-center gap-1">
          <MobileMenu nav={nav} signedIn={!!user} />
          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center">
              <MegaMenu label="Women" href="/women" categories={nav.women} newHref="/women?new=1" />
              <MegaMenu label="Men" href="/men" categories={nav.men} newHref="/men?new=1" />
              <li>
                <Link href="/new" className="eyebrow block px-3 py-3 hover:text-accent">
                  New in
                </Link>
              </li>
              {nav.collections.length > 0 && (
                <li>
                  <Link href="/collections" className="eyebrow block px-3 py-3 hover:text-accent">
                    Collections
                  </Link>
                </li>
              )}
            </ul>
          </nav>
        </div>

        <Wordmark />

        <div className="flex items-center justify-end gap-0.5">
          <form action="/search" role="search" className="relative mr-2 hidden xl:block">
            <label htmlFor="header-search" className="sr-only">
              Search products
            </label>
            <input
              id="header-search"
              name="q"
              type="search"
              placeholder="Search shirts, dresses, linen…"
              className="h-10 w-64 border-b border-line bg-transparent pl-8 pr-2 text-sm placeholder:text-muted focus:border-ink focus:outline-none"
            />
            <SearchIcon className="pointer-events-none absolute left-1 top-1/2 size-4.5 -translate-y-1/2 text-muted" />
          </form>
          <Link href="/search" aria-label="Search" className="grid size-10 place-items-center hover:bg-stone xl:hidden">
            <SearchIcon />
          </Link>
          <Link
            href={user ? "/account" : "/login"}
            aria-label={user ? "Your account" : "Sign in"}
            className="hidden size-10 place-items-center hover:bg-stone sm:grid"
          >
            <UserIcon />
          </Link>
          <Link href="/wishlist" aria-label="Saved items" className="grid size-10 place-items-center hover:bg-stone">
            <HeartIcon />
          </Link>
          <Link
            href="/cart"
            aria-label={`Shopping bag, ${count} ${count === 1 ? "item" : "items"}`}
            className="relative grid size-10 place-items-center hover:bg-stone"
          >
            <BagIcon />
            {count > 0 && (
              <span className="absolute right-0.5 top-0.5 grid min-w-4.5 place-items-center rounded-full bg-ink px-1 text-[0.62rem] font-semibold leading-[1.1rem] text-paper">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}

/** Desktop mega-menu: opens on hover and on keyboard focus (focus-within), no JavaScript needed. */
function MegaMenu({
  label,
  href,
  categories,
  newHref,
}: {
  label: string;
  href: string;
  categories: { name: string; slug: string }[];
  newHref: string;
}) {
  return (
    <li className="group">
      <Link href={href} className="eyebrow block px-3 py-3 hover:text-accent group-focus-within:text-accent">
        {label}
      </Link>
      <div className="invisible absolute inset-x-0 top-full border-y border-line bg-paper opacity-0 shadow-[0_24px_40px_-24px_rgb(0_0_0/0.25)] transition-opacity duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
        <div className="mx-auto grid max-w-screen-2xl grid-cols-4 gap-10 px-8 py-10">
          <div>
            <p className="eyebrow mb-4 text-muted">Shop {label.toLowerCase()}</p>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href={newHref} className="hover:underline">
                  New arrivals
                </Link>
              </li>
              <li>
                <Link href={href} className="hover:underline">
                  View all
                </Link>
              </li>
            </ul>
          </div>
          <div className="col-span-2">
            <p className="eyebrow mb-4 text-muted">Categories</p>
            {categories.length ? (
              <ul className="grid grid-cols-2 gap-x-8 gap-y-2.5 text-sm">
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link href={`${href}/${c.slug}`} className="hover:underline">
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">New pieces are on their way.</p>
            )}
          </div>
          <div className="border-l border-line pl-10">
            <p className="display text-2xl">Measured, not guessed.</p>
            <p className="mt-2 text-sm text-muted">
              Every size lists real garment measurements in centimetres, so you can compare with a piece you already own.
            </p>
          </div>
        </div>
      </div>
    </li>
  );
}
