import type { Metadata } from "next";
import { CatalogView } from "@/components/store/catalog-view";
import { SearchIcon } from "@/components/ui/icons";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim() ?? "";
  return (
    <>
      <div className="bg-mist px-5 pt-5 lg:px-10 lg:pt-8">
        <form action="/search" role="search" className="relative max-w-3xl">
          <label htmlFor="search-q" className="sr-only">
            Search products
          </label>
          <input
            id="search-q"
            name="q"
            type="search"
            defaultValue={q}
            autoFocus={!q}
            placeholder="Try linen or loafer"
            className="h-15 w-full rounded-2xl bg-surface pl-13 pr-4 text-xl font-semibold placeholder:font-medium placeholder:text-muted-foreground"
          />
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2" />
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
        <div className="bg-mist px-5 pb-24 pt-6 lg:px-10">
          <h1 className="display display-l">Search by piece, colour or fabric.</h1>
        </div>
      )}
    </>
  );
}
