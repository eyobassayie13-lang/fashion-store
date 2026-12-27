import Link from "next/link";
import { isDemoMode } from "@/config/demo";
import { getNavigation } from "@/server/catalog";
import { getCurrentUser } from "@/lib/auth/session";
import { getSettings } from "@/server/settings";
import { HeaderBag, HeaderSearch } from "./header-actions";
import { MobileMenu } from "./mobile-menu";
import { Wordmark } from "./wordmark";

/** White bar that stays in view. The notice above it scrolls away. */
export async function Header({ bagCount }: { bagCount: number }) {
  const [nav, user, settings] = await Promise.all([getNavigation(), getCurrentUser(), getSettings()]);
  const demo = isDemoMode();
  const links = [
    ["Women", "/women"],
    ["Men", "/men"],
    ...(nav.accessories.length ? [["Accessories", "/accessories"]] : []),
    ["New in", "/new"],
    ...(nav.collections.length ? [["Collections", "/collections"]] : []),
  ];

  return (
    <>
      <div className="on-ink text-[0.875rem]">
        <p className="flex h-9 items-center justify-center gap-x-3 px-4 text-center">
          {demo ? (
            <>
              <span className="hidden md:inline">Demonstration store: concept pieces, sandbox orders only.</span>
              <span className="md:hidden">Demo store, sandbox orders only</span>
              <Link href="/demo" className="shrink-0 font-semibold underline underline-offset-4">
                About this demo
              </Link>
            </>
          ) : (
            <span>Delivery across Addis Ababa{settings.cashOnDeliveryEnabled && ". Pay on delivery"}</span>
          )}
        </p>
      </div>
      <header className="sticky top-0 z-40 border-b border-line bg-paper">
        <div className="grid h-14.75 grid-cols-[1fr_auto_1fr] items-center px-2 lg:h-18.75 lg:px-7">
          <div className="flex items-center">
            <MobileMenu nav={nav} signedIn={!!user} demo={demo} />
            <nav aria-label="Main" className="hidden lg:block">
              <ul className="flex whitespace-nowrap font-semibold xl:text-lg">
                {links.map(([label, href]) => (
                  <li key={href} className={href === "/collections" ? "hidden xl:block" : ""}>
                    <Link href={href} className="block rounded-xl px-2.5 py-2.5 hover:bg-stone xl:px-3">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <Wordmark />
          <div className="flex items-center justify-end text-lg font-semibold">
            <Link href="/wishlist" className="hidden rounded-xl px-3 py-2.5 hover:bg-stone xl:block">
              Saved
            </Link>
            <Link href={user ? "/account" : "/login"} className="hidden rounded-xl px-3 py-2.5 hover:bg-stone lg:block">
              {user ? "Account" : "Sign in"}
            </Link>
            <HeaderSearch />
            <HeaderBag count={bagCount} />
          </div>
        </div>
      </header>
    </>
  );
}
