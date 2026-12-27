import type { Metadata } from "next";
import { isDemoMode } from "@/config/demo";
import { Header } from "@/components/store/header";
import { Footer } from "@/components/store/footer";
import { ShopProvider } from "@/components/store/shop-provider";
import { getCartSummary } from "@/server/cart";

// A demonstration store must not be indexed: its products are fictional.
export async function generateMetadata(): Promise<Metadata> {
  return isDemoMode() ? { robots: { index: false, follow: false } } : {};
}

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const bag = await getCartSummary();
  return (
    <ShopProvider bag={bag}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        Skip to content
      </a>
      <Header bagCount={bag.itemCount} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </ShopProvider>
  );
}
