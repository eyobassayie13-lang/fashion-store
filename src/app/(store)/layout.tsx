import type { Metadata } from "next";
import { isDemoMode } from "@/config/demo";
import { Header } from "@/components/store/header";
import { RevealObserver } from "@/components/ui/reveal-observer";
import { Footer } from "@/components/store/footer";

// A demonstration store must not be indexed: its products are fictional.
export async function generateMetadata(): Promise<Metadata> {
  return isDemoMode() ? { robots: { index: false, follow: false } } : {};
}

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        Skip to content
      </a>
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
      <RevealObserver />
    </>
  );
}
