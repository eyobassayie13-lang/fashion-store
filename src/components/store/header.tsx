import Image from "next/image";
import Link from "next/link";
import { brand } from "@/config/brand";
import { DEMO_COPY, isDemoMode } from "@/config/demo";
import { getNavigation } from "@/server/catalog";
import { getCurrentUser } from "@/lib/auth/session";
import { cartItemCount } from "@/server/cart";
import { getSettings } from "@/server/settings";
import { Wordmark } from "./wordmark";
import { MobileMenu } from "./mobile-menu";
import { BagIcon, SearchIcon } from "@/components/ui/icons";

/**
 * Header (DESIGN_SYSTEM §6): a quiet announcement strip, sentence-case navigation on the left,
 * the wordmark centred, and words (not icons) for utilities on desktop. Mobile keeps 44px icon targets.
 */
export async function Header() {
  const [nav, user, count, settings] = await Promise.all([getNavigation(), getCurrentUser(), cartItemCount(), getSettings()]);
  const demo = isDemoMode();

  const service = [
    "Delivery across Addis Ababa",
    settings.cashOnDeliveryEnabled ? "Pay on delivery" : null,
    settings.exchangesEnabled ? `Exchanges within ${settings.returnWindowDays} days` : null,
  ].filter(Boolean) as string[];

  return (
    <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-sm supports-[backdrop-filter]:bg-paper/88">
      <div className="bg-stone text-ink-soft">
        {demo ? (
          <p className="mx-auto flex min-h-9 max-w-[100rem] items-center justify-center gap-x-3 px-5 py-2 text-center text-[0.78rem] leading-snug">
            <span className="hidden sm:inline">{DEMO_COPY.banner}</span>
            <span className="sm:hidden">Demonstration store · sandbox orders only</span>
            <Link href="/demo" className="link-quiet shrink-0 text-ink">
              About this demo
            </Link>
          </p>
        ) : (
          <ul className="mx-auto flex h-9 max-w-[100rem] items-center justify-center gap-8 overflow-hidden px-5 text-[0.78rem]">
            {service.map((s, i) => (
              <li key={s} className={i > 0 ? "hidden sm:block" : ""}>
                {s}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-b border-line">
        <div className="mx-auto grid h-16 max-w-[100rem] grid-cols-[1fr_auto_1fr] items-center gap-3 px-3 sm:px-5 lg:h-[4.75rem] lg:px-10">
          <div className="flex items-center">
            <MobileMenu nav={nav} signedIn={!!user} demo={demo} />
            <nav aria-label="Main" className="hidden lg:block">
              <ul className="-ml-3 flex items-center text-[0.875rem]">
                <MegaMenu label="Women" href="/women" categories={nav.women} image={brand.campaign.womenImage} />
                <MegaMenu label="Men" href="/men" categories={nav.men} image={brand.campaign.menImage} />
                {nav.accessories.length > 0 && (
                  <MegaMenu label="Accessories" href="/accessories" categories={nav.accessories} image={brand.campaign.accessoriesImage} />
                )}
                <li>
                  <Link href="/new" className="block px-3 py-3 hover:text-accent">
                    New in
                  </Link>
                </li>
                {nav.collections.length > 0 && (
                  <li className="hidden xl:block">
                    <Link href="/collections" className="block px-3 py-3 hover:text-accent">
                      Collections
                    </Link>
                  </li>
                )}
              </ul>
            </nav>
          </div>

          <Wordmark />

          <div className="flex items-center justify-end text-[0.875rem]">
            {/* Desktop: words */}
            <ul className="hidden items-center lg:flex">
              <li>
                <Link href="/search" className="block px-3 py-3 hover:text-accent">
                  Search
                </Link>
              </li>
              <li>
                <Link href={user ? "/account" : "/login"} className="block px-3 py-3 hover:text-accent">
                  {user ? "Account" : "Sign in"}
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="block px-3 py-3 hover:text-accent">
                  Saved
                </Link>
              </li>
              <li>
                <Link href="/cart" aria-label={`Bag, ${count} ${count === 1 ? "item" : "items"}`} className="block py-3 pl-3 hover:text-accent">
                  Bag <span className="tabular-nums">({count})</span>
                </Link>
              </li>
            </ul>
            {/* Mobile: icons with 44px targets */}
            <Link href="/search" aria-label="Search" className="grid size-11 place-items-center lg:hidden">
              <SearchIcon />
            </Link>
            <Link href="/cart" aria-label={`Bag, ${count} ${count === 1 ? "item" : "items"}`} className="relative grid size-11 place-items-center lg:hidden">
              <BagIcon />
              {count > 0 && (
                <span className="absolute right-1 top-1.5 grid min-w-4.5 place-items-center rounded-full bg-ink px-1 text-[0.6rem] font-medium leading-[1.1rem] text-paper tabular-nums">
                  {count}
                </span>
              )}
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}

/** Desktop mega-menu: opens on hover and on keyboard focus (focus-within), no JavaScript needed. */
function MegaMenu({ label, href, categories, image }: { label: string; href: string; categories: { name: string; slug: string }[]; image: string }) {
  return (
    <li className="group">
      <Link href={href} className="block px-3 py-3 hover:text-accent group-focus-within:text-accent">
        {label}
      </Link>
      <div className="invisible absolute inset-x-0 top-full border-y border-line bg-paper opacity-0 shadow-[0_40px_60px_-40px_rgb(23_56_46/0.25)] transition-[opacity,visibility] duration-200 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
        <div className="mx-auto grid max-w-[100rem] grid-cols-12 gap-10 px-10 py-12">
          <ul className="col-span-3 space-y-3.5">
            <li>
              <Link href={`${href}?new=1`} className="hover:text-accent">
                New arrivals
              </Link>
            </li>
            <li>
              <Link href={href} className="hover:text-accent">
                View all {label.toLowerCase()}
              </Link>
            </li>
          </ul>
          <div className="col-span-5">
            {categories.length ? (
              <ul className="grid grid-cols-2 gap-x-10 gap-y-3.5">
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link href={`${href}/${c.slug}`} className="text-ink-soft hover:text-accent">
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">New pieces are on their way.</p>
            )}
          </div>
          <Link href={href} className="group/img col-span-4 flex items-end gap-6">
            <span className="relative block aspect-[4/5] w-36 shrink-0 overflow-hidden bg-stone">
              <Image src={image} alt="" fill sizes="144px" className="object-cover transition-transform duration-700 group-hover/img:scale-[1.02]" />
            </span>
            <span className="pb-1">
              <span className="display display-s block">{label}</span>
              <span className="link-quiet mt-2 inline-block text-[0.8125rem] text-ink-soft">Explore the edit</span>
            </span>
          </Link>
        </div>
      </div>
    </li>
  );
}
