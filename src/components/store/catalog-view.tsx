import Link from "next/link";
import { facetsFor, getNavigation, listProducts, parseFilters, type CatalogFilters } from "@/server/catalog";
import { wishlistIds } from "@/server/wishlist";
import { FilterPanel } from "./filter-panel";
import { ProductGrid } from "./product-card";
import { Breadcrumbs, EmptyState, Pagination } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { CloseIcon } from "@/components/ui/icons";

type SP = Record<string, string | string[] | undefined>;

/** Shared product listing used by Men, Women, New in, Shop, Search, category and collection pages. */
export async function CatalogView({
  basePath,
  searchParams,
  fixed,
  title,
  intro,
  crumbs,
}: {
  basePath: string;
  searchParams: SP;
  /** Filters implied by the page itself (e.g. gender on /men, category on /men/shirts). */
  fixed: Pick<CatalogFilters, "gender" | "category" | "categoryIn" | "categoryNotIn" | "collection" | "newArrivals">;
  title: string;
  intro?: string | null;
  crumbs: { label: string; href?: string }[];
}) {
  const parsed = parseFilters(searchParams);
  const filters: CatalogFilters = { ...parsed, ...stripUndefined(fixed) };
  const showCategories = !fixed.category;

  const [{ products, total, page, pageCount }, facets, wish] = await Promise.all([
    listProducts(filters),
    facetsFor({ gender: filters.gender, collection: filters.collection, newArrivals: filters.newArrivals, q: filters.q, category: fixed.category, categoryIn: fixed.categoryIn, categoryNotIn: fixed.categoryNotIn }),
    wishlistIds(),
  ]);

  const qs = (overrides: Record<string, string | string[] | null>) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(searchParams)) {
      if (v == null || k === "page") continue;
      for (const item of Array.isArray(v) ? v : [v]) params.append(k, item);
    }
    for (const [k, v] of Object.entries(overrides)) {
      params.delete(k);
      if (v == null) continue;
      for (const item of Array.isArray(v) ? v : [v]) params.append(k, item);
    }
    const s = params.toString();
    return s ? `${basePath}?${s}` : basePath;
  };

  const chips: { label: string; href: string }[] = [];
  if (showCategories && filters.category) {
    const cat = facets.categories.find((c) => c.slug === filters.category);
    chips.push({ label: cat?.name ?? filters.category, href: qs({ category: null }) });
  }
  for (const s of filters.sizes ?? []) chips.push({ label: `Size ${s}`, href: qs({ size: (filters.sizes ?? []).filter((x) => x !== s) }) });
  for (const c of filters.colors ?? []) chips.push({ label: c, href: qs({ color: (filters.colors ?? []).filter((x) => x !== c) }) });
  if (filters.minCents != null || filters.maxCents != null) {
    const lo = filters.minCents != null ? (filters.minCents / 100).toLocaleString("en-US") : "Any";
    const hi = filters.maxCents != null ? (filters.maxCents / 100).toLocaleString("en-US") : "any";
    chips.push({ label: `${lo} to ${hi} birr`, href: qs({ min: null, max: null }) });
  }
  if (filters.inStock) chips.push({ label: "In stock", href: qs({ availability: null }) });

  const panelKey = JSON.stringify(searchParams);
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

  // Category links keep the shopper inside the department; other filters are dropped on purpose.
  const dept = fixed.gender === "WOMEN" ? "/women" : fixed.gender === "MEN" ? "/men" : fixed.categoryIn || basePath.startsWith("/accessories") ? "/accessories" : null;
  const nav = dept ? await getNavigation() : null;
  const pills = dept && nav ? nav[dept.slice(1) as "women" | "men" | "accessories"] : [];

  return (
    <div>
      <header className="bg-mist">
        <div className="px-5 pb-6 pt-5 lg:px-10 lg:pb-9 lg:pt-8">
          {!dept && <Breadcrumbs items={crumbs} />}
          <h1 className="display display-xl">{title}</h1>
          {intro && <p className="mt-4 max-w-xl lg:text-lg">{intro}</p>}
        </div>
        {pills.length > 0 && (
          <nav aria-label="Categories">
            <ul className="rail flex scroll-px-5 gap-2 overflow-x-auto lg:scroll-px-10 px-5 pb-5 lg:px-10 lg:pb-8">
              {[{ name: "All", slug: "" }, ...pills].map((c) => {
                const href = c.slug ? `${dept}/${c.slug}` : dept!;
                const current = href === basePath;
                return (
                  <li key={href} className="shrink-0">
                    <Link
                      href={href}
                      aria-current={current ? "page" : undefined}
                      className={`grid h-11 place-items-center rounded-xl px-4 font-semibold ${current ? "bg-ink text-paper" : "bg-surface hover:text-brand"}`}
                    >
                      {c.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </header>

      <FilterPanel
        key={panelKey}
        action={basePath}
        facets={facets}
        showCategories={showCategories}
        total={total}
        active={{
          q: filters.q,
          category: filters.category,
          sizes: filters.sizes ?? [],
          colors: filters.colors ?? [],
          min: first(searchParams.min),
          max: first(searchParams.max),
          inStock: !!filters.inStock,
          newArrivals: !!parsed.newArrivals,
          sort: filters.sort ?? "newest",
        }}
      >
        {chips.length > 0 && (
          <ul className="flex flex-wrap items-center gap-2 px-5 pb-4 lg:px-10" aria-label="Active filters">
            {chips.map((c) => (
              <li key={c.label}>
                <Link
                  href={c.href}
                  scroll={false}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-stone px-4 font-semibold hover:bg-line"
                  aria-label={`Remove filter ${c.label}`}
                >
                  {c.label} <CloseIcon size={18} aria-hidden="true" />
                </Link>
              </li>
            ))}
            <li>
              <Link href={filters.q ? `${basePath}?q=${encodeURIComponent(filters.q)}` : basePath} scroll={false} className="link-quiet ml-1 inline-block py-2 font-semibold">
                Clear all
              </Link>
            </li>
          </ul>
        )}

        <section aria-labelledby="results-title">
          <h2 id="results-title" className="sr-only">
            Pieces
          </h2>
          {products.length > 0 ? (
            <ProductGrid products={products} wishlist={wish} back={qs({})} />
          ) : (
            <EmptyState
              title={chips.length ? "No matches" : filters.q ? `Nothing found for “${filters.q}”` : "Coming soon"}
              action={
                chips.length ? (
                  <ButtonLink href={filters.q ? `${basePath}?q=${encodeURIComponent(filters.q)}` : basePath} variant="outline">
                    Clear filters
                  </ButtonLink>
                ) : (
                  <ButtonLink href="/new" variant="outline">
                    See what&apos;s new
                  </ButtonLink>
                )
              }
            >
              {chips.length
                ? "Try removing a filter or two to see more pieces."
                : filters.q
                  ? "Check the spelling or try a broader word such as “shirt” or “dress”."
                  : "We are adding new pieces to this edit. Please check back soon."}
            </EmptyState>
          )}
          <Pagination page={page} pageCount={pageCount} hrefFor={(p) => qs({ page: p > 1 ? String(p) : null })} />
        </section>
      </FilterPanel>
    </div>
  );
}

function stripUndefined<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}
