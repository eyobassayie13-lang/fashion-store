import type { Metadata } from "next";
import { CatalogView } from "@/components/store/catalog-view";
import { SearchIcon } from "@/components/ui/icons";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim() ?? "";
  return (
    <>
      <div className="mx-auto max-w-screen-2xl px-5 pt-8 lg:px-10">
        <form action="/search" role="search" className="relative mx-auto max-w-2xl">
          <label htmlFor="search-q" className="sr-only">
            Search products
          </label>
          <input
            id="search-q"
            name="q"
            type="search"
            defaultValue={q}
            autoFocus={!q}
            placeholder="Search for shirts, linen, dresses, black…"
            className="h-14 w-full border-b-2 border-ink bg-transparent pl-10 pr-4 text-lg placeholder:text-muted focus:outline-none"
          />
          <SearchIcon className="absolute left-1 top-1/2 -translate-y-1/2" />
        </form>
      </div>
      {q ? (
        <CatalogView
          basePath="/search"
          searchParams={sp}
          fixed={{}}
          title={`Results for “${q}”`}
          crumbs={[{ label: "Home", href: "/" }, { label: "Search" }]}
        />
      ) : (
        <p className="mx-auto max-w-2xl px-4 py-16 text-center text-sm text-muted">
          Search by product, category, colour or fabric.
        </p>
      )}
    </>
  );
}
