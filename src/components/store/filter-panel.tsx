"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/kit/sheet";
import { Button } from "@/components/ui/button";
import { CloseIcon, FilterIcon } from "@/components/ui/icons";

export type FacetData = {
  sizes: string[];
  colors: { name: string; hex: string | null }[];
  categories: { name: string; slug: string; count: number }[];
  minPriceCents: number;
  maxPriceCents: number;
};

export type ActiveFilters = {
  q?: string;
  category?: string;
  sizes: string[];
  colors: string[];
  min?: string;
  max?: string;
  inStock: boolean;
  newArrivals: boolean;
  sort: string;
};

const SORTS = [
  ["newest", "Newest"],
  ["popular", "Most popular"],
  ["price-asc", "Price: low to high"],
  ["price-desc", "Price: high to low"],
] as const;

/**
 * Filters live in one sheet on every screen size, so the photos get the whole width.
 * Nothing changes until "Show results"; empty fields are left out of the URL. Sorting applies at once.
 */
export function FilterPanel({
  action,
  facets,
  active,
  showCategories,
  total,
  children,
}: {
  action: string;
  facets: FacetData;
  active: ActiveFilters;
  showCategories: boolean;
  total: number;
  children?: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const activeCount =
    active.sizes.length + active.colors.length + (active.category && showCategories ? 1 : 0) + (active.min || active.max ? 1 : 0) + (active.inStock ? 1 : 0);

  function go(params: URLSearchParams) {
    const qs = params.toString();
    startTransition(() => router.push(qs ? `${action}?${qs}` : action, { scroll: false }));
  }
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const params = new URLSearchParams();
    for (const [k, v] of new FormData(e.currentTarget).entries()) {
      if (typeof v === "string" && v.trim() !== "") params.append(k, v.trim());
    }
    if (active.sort !== "newest") params.set("sort", active.sort);
    setOpen(false);
    go(params);
  }
  function onSort(sort: string) {
    const params = new URLSearchParams(window.location.search);
    params.delete("page");
    if (sort === "newest") params.delete("sort");
    else params.set("sort", sort);
    go(params);
  }

  return (
    <div>
      <div className="sticky top-15 z-20 flex items-center gap-3 bg-paper px-5 py-3 lg:top-19 lg:px-10">
        <button type="button" onClick={() => setOpen(true)} className="inline-flex h-12 items-center gap-2 rounded-2xl bg-ink px-5 font-semibold text-paper hover:bg-ink-soft">
          <FilterIcon size={20} aria-hidden="true" /> Filter{activeCount > 0 && ` (${activeCount})`}
        </button>
        <p className="ml-auto whitespace-nowrap text-ink-soft" aria-live="polite">
          {pending ? "Updating…" : `${total} ${total === 1 ? "piece" : "pieces"}`}
        </p>
        <select
          value={active.sort}
          onChange={(e) => onSort(e.target.value)}
          aria-label="Sort products"
          className="h-12 min-w-0 max-w-40 rounded-2xl border-2 border-line bg-surface px-3 font-semibold sm:max-w-none"
        >
          {SORTS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </div>
      <div className={pending ? "opacity-50 transition-opacity duration-200" : ""}>{children}</div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" showCloseButton={false}>
          <form action={action} method="get" onSubmit={onSubmit} aria-label="Filter products" className="flex min-h-0 flex-1 flex-col">
            <div className="flex h-[4.25rem] shrink-0 items-center justify-between pl-5 pr-3">
              <SheetTitle>Filter</SheetTitle>
              <SheetClose aria-label="Close filters" className="grid size-12 place-items-center rounded-xl hover:bg-stone">
                <CloseIcon size={24} aria-hidden="true" />
              </SheetClose>
            </div>
        {active.q && <input type="hidden" name="q" value={active.q} />}
        {active.newArrivals && <input type="hidden" name="new" value="1" />}
        {!showCategories && active.category && <input type="hidden" name="category" value={active.category} />}

        <div className="flex flex-1 flex-col gap-8 overflow-y-auto overscroll-contain px-5 pb-8 pt-2">
          {showCategories && facets.categories.length > 0 && (
            <Group title="Category">
              <div className="flex flex-wrap gap-2">
                <Pill type="radio" name="category" value="" defaultChecked={!active.category}>
                  All
                </Pill>
                {facets.categories.map((c) => (
                  <Pill key={c.slug} type="radio" name="category" value={c.slug} defaultChecked={active.category === c.slug}>
                    {c.name}
                  </Pill>
                ))}
              </div>
            </Group>
          )}

          {facets.sizes.length > 0 && (
            <Group title="Size">
              <div className="flex flex-wrap gap-2">
                {facets.sizes.map((s) => (
                  <Pill key={s} type="checkbox" name="size" value={s} defaultChecked={active.sizes.includes(s)}>
                    {s}
                  </Pill>
                ))}
              </div>
            </Group>
          )}

          {facets.colors.length > 0 && (
            <Group title="Colour">
              <div className="flex flex-wrap gap-2">
                {facets.colors.map((c) => (
                  <Pill key={c.name} type="checkbox" name="color" value={c.name} defaultChecked={active.colors.some((x) => x.toLowerCase() === c.name.toLowerCase())}>
                    <span className="size-5 rounded-full border border-ink/25" style={{ background: c.hex ?? "var(--stone)" }} aria-hidden="true" />
                    {c.name}
                  </Pill>
                ))}
              </div>
            </Group>
          )}

          <Group title="Price in birr">
            <div className="flex items-center gap-2">
              <label className="flex-1">
                <span className="sr-only">Minimum price in birr</span>
                <input
                  type="number"
                  name="min"
                  min={0}
                  inputMode="numeric"
                  defaultValue={active.min}
                  placeholder={String(Math.floor(facets.minPriceCents / 100))}
                  className="h-13 w-full rounded-2xl border-2 border-line bg-surface px-4 text-lg"
                />
              </label>
              <span className="text-ink-soft">to</span>
              <label className="flex-1">
                <span className="sr-only">Maximum price in birr</span>
                <input
                  type="number"
                  name="max"
                  min={0}
                  inputMode="numeric"
                  defaultValue={active.max}
                  placeholder={String(Math.ceil(facets.maxPriceCents / 100))}
                  className="h-13 w-full rounded-2xl border-2 border-line bg-surface px-4 text-lg"
                />
              </label>
            </div>
          </Group>

          <Group title="Availability">
            <Pill type="checkbox" name="availability" value="in-stock" defaultChecked={active.inStock}>
              In stock only
            </Pill>
          </Group>
        </div>

            <div className="on-ink grid shrink-0 grid-cols-[auto_1fr] items-center gap-5 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
              <Link href={action + (active.q ? `?q=${encodeURIComponent(active.q)}` : "")} onClick={() => setOpen(false)} className="link-quiet py-2 font-semibold">
                Clear all
              </Link>
              <Button type="submit" size="lg">
                Show results
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 text-lg font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

/** A choice drawn as a button, for radio groups and checkboxes alike. */
function Pill({ children, ...input }: ComponentProps<"input">) {
  return (
    <label className="cursor-pointer">
      <input {...input} className="peer sr-only" />
      <span className="flex h-12 min-w-13 items-center justify-center gap-2 rounded-xl border-2 border-line px-3.5 font-semibold hover:border-ink peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
        {children}
      </span>
    </label>
  );
}
