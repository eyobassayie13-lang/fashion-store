"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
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
 * One GET form drives both the desktop sidebar and the mobile full-screen sheet.
 * Without JavaScript it submits normally; with JavaScript changes apply instantly
 * and empty fields are left out of the URL.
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
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const activeCount =
    active.sizes.length + active.colors.length + (active.category && showCategories ? 1 : 0) + (active.min || active.max ? 1 : 0) + (active.inStock ? 1 : 0);

  function navigate(form: HTMLFormElement) {
    const params = new URLSearchParams();
    for (const [k, v] of new FormData(form).entries()) {
      if (typeof v === "string" && v.trim() !== "" && !(k === "sort" && v === "newest")) params.append(k, v.trim());
    }
    const qs = params.toString();
    startTransition(() => router.push(qs ? `${action}?${qs}` : action, { scroll: false }));
  }
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    navigate(e.currentTarget);
  }
  function onChange() {
    // On desktop apply immediately; inside the mobile sheet wait for "Show results".
    if (!open && formRef.current) navigate(formRef.current);
  }

  return (
    <div className="lg:grid lg:grid-cols-[14.5rem_1fr] lg:gap-10 xl:gap-14">
      <form
        id="catalog-filters"
        ref={formRef}
        action={action}
        method="get"
        onSubmit={onSubmit}
        onChange={onChange}
        aria-label="Filter products"
        className={
          open
            ? "fixed inset-0 z-50 flex flex-col bg-paper lg:static lg:z-auto"
            : "hidden lg:sticky lg:top-32 lg:block lg:self-start lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto"
        }
      >
        {active.q && <input type="hidden" name="q" value={active.q} />}
        {active.newArrivals && <input type="hidden" name="new" value="1" />}
        {!showCategories && active.category && <input type="hidden" name="category" value={active.category} />}

        <div className="flex items-center justify-between border-b border-line px-4 py-3 lg:hidden">
          <p className="eyebrow">Filter & sort</p>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close filters" className="grid size-10 place-items-center">
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto px-4 lg:px-0">
          {showCategories && facets.categories.length > 0 && (
            <Group title="Category" defaultOpen>
              <ul className="space-y-2">
                <li>
                  <Radio name="category" value="" checked={!active.category} label="All" />
                </li>
                {facets.categories.map((c) => (
                  <li key={c.slug}>
                    <Radio name="category" value={c.slug} checked={active.category === c.slug} label={c.name} count={c.count} />
                  </li>
                ))}
              </ul>
            </Group>
          )}

          {facets.sizes.length > 0 && (
            <Group title="Size" defaultOpen>
              <div className="flex flex-wrap gap-2">
                {facets.sizes.map((s) => (
                  <label key={s} className="cursor-pointer">
                    <input type="checkbox" name="size" value={s} defaultChecked={active.sizes.includes(s)} className="peer sr-only" />
                    <span className="grid h-9 min-w-11 place-items-center border border-line px-2.5 text-xs peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
                      {s}
                    </span>
                  </label>
                ))}
              </div>
            </Group>
          )}

          {facets.colors.length > 0 && (
            <Group title="Colour" defaultOpen>
              <ul className="grid grid-cols-2 gap-2">
                {facets.colors.map((c) => (
                  <li key={c.name}>
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                      <input type="checkbox" name="color" value={c.name} defaultChecked={active.colors.some((x) => x.toLowerCase() === c.name.toLowerCase())} className="size-4 accent-ink" />
                      <span className="size-4 rounded-full border border-line" style={{ background: c.hex ?? "var(--stone)" }} aria-hidden="true" />
                      {c.name}
                    </label>
                  </li>
                ))}
              </ul>
            </Group>
          )}

          <Group title="Price (ETB)" defaultOpen={!!(active.min || active.max)}>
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
                  className="h-10 w-full border border-line bg-surface px-2.5 text-sm focus:border-ink focus:outline-none"
                />
              </label>
              <span className="text-muted">–</span>
              <label className="flex-1">
                <span className="sr-only">Maximum price in birr</span>
                <input
                  type="number"
                  name="max"
                  min={0}
                  inputMode="numeric"
                  defaultValue={active.max}
                  placeholder={String(Math.ceil(facets.maxPriceCents / 100))}
                  className="h-10 w-full border border-line bg-surface px-2.5 text-sm focus:border-ink focus:outline-none"
                />
              </label>
            </div>
            <button type="submit" className="mt-3 hidden text-xs font-semibold uppercase tracking-wider underline underline-offset-4 lg:inline">
              Apply price
            </button>
          </Group>

          <Group title="Availability" defaultOpen>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" name="availability" value="in-stock" defaultChecked={active.inStock} className="size-4 accent-ink" />
              In stock only
            </label>
          </Group>
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-line p-4 lg:hidden">
          <a href={action + (active.q ? `?q=${encodeURIComponent(active.q)}` : "")} className="grid h-12 place-items-center border border-ink text-xs font-semibold uppercase tracking-wider">
            Clear all
          </a>
          <button
            type="submit"
            onClick={() => setOpen(false)}
            className="h-12 bg-ink text-xs font-semibold uppercase tracking-wider text-paper"
          >
            Show results
          </button>
        </div>
        <noscript>
          <button type="submit" className="mt-4 h-11 w-full bg-ink text-xs font-semibold uppercase text-paper">
            Apply filters
          </button>
        </noscript>
      </form>
      <div>
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3 border-y border-line py-3 lg:border-t-0 lg:pt-0">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex h-10 items-center gap-2 border border-ink px-4 text-xs font-semibold uppercase tracking-wider lg:hidden"
        >
          <FilterIcon width={16} height={16} /> Filter & sort{activeCount > 0 && ` (${activeCount})`}
        </button>
        <p className="hidden text-sm text-muted lg:block" aria-live="polite">
          {pending ? "Updating…" : `${total} ${total === 1 ? "item" : "items"}`}
        </p>
        <label className="ml-auto flex items-center gap-2 text-sm">
          <span className="hidden text-muted sm:inline">Sort by</span>
          <select
            name="sort"
            form="catalog-filters"
            defaultValue={active.sort}
            onChange={() => formRef.current && navigate(formRef.current)}
            className="h-10 border border-line bg-surface px-3 text-sm focus:border-ink focus:outline-none"
            aria-label="Sort products"
          >
            {SORTS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
      </div>
        {children}
      </div>
    </div>
  );
}

function Group({ title, defaultOpen, children }: { title: string; defaultOpen?: boolean; children: ReactNode }) {
  return (
    <details open={defaultOpen} className="group border-b border-line py-4">
      <summary className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider">
        {title}
        <span aria-hidden="true" className="text-lg leading-none transition-transform group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="pt-4">{children}</div>
    </details>
  );
}

function Radio({ name, value, checked, label, count }: { name: string; value: string; checked: boolean; label: string; count?: number }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input type="radio" name={name} value={value} defaultChecked={checked} className="size-4 accent-ink" />
      <span className="flex-1">{label}</span>
      {count != null && <span className="text-xs text-muted">{count}</span>}
    </label>
  );
}
