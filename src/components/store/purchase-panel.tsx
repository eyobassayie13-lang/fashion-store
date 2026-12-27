"use client";

import { useActionState, useMemo, useState } from "react";
import { addToCart, type CartActionState } from "@/app/(store)/actions/cart";
import { Sheet, SheetContent, SheetTitle } from "@/components/kit/sheet";
import { formatBirr } from "@/lib/format";
import { useShop } from "./shop-provider";
import { RulerIcon } from "@/components/ui/icons";

export type PanelVariant = { id: string; size: string; color: string; colorHex: string | null; available: number; lowStock: boolean };
export type MeasurementTable = {
  columns: { key: string; label: string }[];
  rows: { size: string; values: (number | null)[] }[];
} | null;

/**
 * Colour + size selection. The chosen pair maps to exactly one inventory variant; sold-out
 * sizes are shown but cannot be added. The server re-checks stock when adding.
 */
export function PurchasePanel({
  name,
  priceCents,
  variants,
  measurements,
  fitDescription,
  sizeGuide = true,
  demo = false,
  conceptNote,
}: {
  name: string;
  priceCents: number;
  variants: PanelVariant[];
  measurements: MeasurementTable;
  fitDescription: string | null;
  /** Garments have a size guide; bags, shoes and small accessories do not. */
  sizeGuide?: boolean;
  /** Demo mode: stock is fictional, so no "only N left" messages (no fake urgency). */
  demo?: boolean;
  /** Shown above the add-to-bag button for concept/sample products. */
  conceptNote?: string;
}) {
  const colors = useMemo(() => {
    const m = new Map<string, { name: string; hex: string | null; available: number }>();
    for (const v of variants) {
      const c = m.get(v.color) ?? { name: v.color, hex: v.colorHex, available: 0 };
      c.available += v.available;
      m.set(v.color, c);
    }
    return [...m.values()];
  }, [variants]);

  const [color, setColor] = useState<string>(() => colors.find((c) => c.available > 0)?.name ?? colors[0]?.name ?? "");
  const sizesForColor = variants.filter((v) => v.color === color);
  const [size, setSize] = useState<string | null>(() => (sizesForColor.length === 1 && sizesForColor[0].available > 0 ? sizesForColor[0].size : null));
  const selected = sizesForColor.find((v) => v.size === size) ?? null;
  const { openBag } = useShop();
  const [state, formAction, pending] = useActionState<CartActionState, FormData>(async (prev, data) => {
    const result = await addToCart(prev, data);
    // The bag opens with the confirmation; only problems are shown here.
    if (!result?.ok) return result;
    openBag(result.message);
    return null;
  }, null);
  const [tried, setTried] = useState(false);
  const [guide, setGuide] = useState(false);
  const allSoldOut = variants.every((v) => v.available === 0);

  return (
    <div>
      {colors.length > 0 && (
        <fieldset className="mt-6">
          <legend className="text-lg font-semibold">
            Colour: <span className="font-normal text-ink-soft">{color}</span>
          </legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {colors.map((c) => (
              <label key={c.name} className="cursor-pointer" title={c.available ? c.name : `${c.name} — sold out`}>
                <input
                  type="radio"
                  name="color"
                  value={c.name}
                  checked={color === c.name}
                  onChange={() => {
                    setColor(c.name);
                    const next = variants.filter((v) => v.color === c.name);
                    setSize(next.some((v) => v.size === size && v.available > 0) ? size : null);
                  }}
                  className="peer sr-only"
                />
                <span
                  className={`flex h-12 items-center gap-2.5 rounded-xl border-2 px-3.5 font-semibold peer-checked:border-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand ${
                    c.available ? "border-line" : "border-line text-muted-foreground line-through"
                  }`}
                >
                  <span className="size-5 rounded-full border border-ink/25" style={{ background: c.hex ?? "var(--stone)" }} aria-hidden="true" />
                  {c.name}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="mt-7">
        <div className="flex items-center justify-between">
          <legend className="text-lg font-semibold">
            Size{size && <span className="font-normal text-ink-soft">: {size}</span>}
          </legend>
          {sizeGuide && (
            <button type="button" onClick={() => setGuide(true)} className="inline-flex items-center link-quiet gap-1.5 py-2 font-semibold">
              <RulerIcon size={20} aria-hidden="true" /> Size guide
            </button>
          )}
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5">
          {sizesForColor.map((v) => (
            <label key={v.id} className={v.available ? "cursor-pointer" : "cursor-not-allowed"}>
              <input
                type="radio"
                name="size"
                value={v.size}
                checked={size === v.size}
                disabled={v.available === 0}
                onChange={() => setSize(v.size)}
                className="peer sr-only"
              />
              <span
                className={`grid h-14 place-items-center rounded-xl border-2 text-lg font-semibold peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand ${
                  v.available ? "border-line hover:border-ink" : "border-transparent bg-stone text-muted-foreground line-through"
                }`}
              >
                {v.size}
                <span className="sr-only">{v.available ? "" : " (sold out)"}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="mt-3 min-h-6 font-semibold" aria-live="polite">
          {tried && !selected && <span className="text-danger">Please select a size.</span>}
          {!demo && selected?.lowStock && <span className="text-brand">Only {selected.available} left in this size.</span>}
        </p>
        {fitDescription && <p className="text-ink-soft">{fitDescription}</p>}
      </fieldset>

      <form
        action={formAction}
        onSubmit={(e) => {
          if (!selected) {
            e.preventDefault();
            setTried(true);
          }
        }}
        className="mt-6"
      >
        {conceptNote && <p className="mb-4 rounded-2xl bg-warning-soft px-4 py-3 text-[0.9375rem] leading-snug text-ink">{conceptNote}</p>}
        <input type="hidden" name="variantId" value={selected?.id ?? ""} />
        <input type="hidden" name="quantity" value="1" />
        <button
          type="submit"
          disabled={pending || allSoldOut || (selected != null && selected.available === 0)}
          className="h-15 w-full rounded-2xl bg-ink text-xl font-semibold text-paper transition-[background-color,scale] duration-200 hover:bg-ink-soft active:scale-[0.98] disabled:opacity-45"
        >
          {allSoldOut ? "Sold out" : pending ? "Adding…" : demo ? "Add to bag (sandbox)" : "Add to bag"}
        </button>
        {state && (
          <p role="alert" className="mt-3 rounded-2xl bg-danger-soft px-4 py-3 text-danger">
            {state.message}
          </p>
        )}
      </form>

      {/* Mobile sticky purchase bar */}
      <div className="on-ink fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:hidden">
        <div className="min-w-0 flex-1">
          <p className="display text-[1.625rem]">{formatBirr(priceCents)}</p>
          <p className="mt-0.5 truncate text-[0.9375rem] text-muted-foreground">
            {size ? `Size ${size}, ${name}` : name}
          </p>
        </div>
        <form
          action={formAction}
          onSubmit={(e) => {
            if (!selected) {
              e.preventDefault();
              setTried(true);
              document.getElementById("purchase")?.scrollIntoView({ behavior: "smooth", block: "center" });
            }
          }}
        >
          <input type="hidden" name="variantId" value={selected?.id ?? ""} />
          <button type="submit" disabled={pending || allSoldOut} className="h-14 rounded-2xl bg-ink px-6 text-lg font-semibold text-paper disabled:opacity-45">
            {allSoldOut ? "Sold out" : pending ? "Adding…" : "Add to bag"}
          </button>
        </form>
      </div>

      <Sheet open={guide} onOpenChange={setGuide}>
        <SheetContent side="bottom">
          <div className="flex h-[4.25rem] shrink-0 items-center px-5">
            <SheetTitle>Size guide</SheetTitle>
          </div>
          <div className="overflow-y-auto overscroll-contain px-5 pb-8">
            <SizeTable table={measurements} />
            {demo && <p className="mt-3 text-[0.9375rem] text-ink-soft">Sample measurements for demonstration.</p>}
            <h3 className="mt-6 text-lg font-semibold">How we measure</h3>
            <p className="mt-1.5 text-ink-soft">
              Measurements are taken from the garment itself, laid flat, in centimetres. Chest, waist and hip are measured across the
              front and doubled. Length is measured from the highest point of the shoulder (or the waistband) to the hem. Compare
              them with a similar piece you own that fits you well.
            </p>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export function SizeTable({ table }: { table: MeasurementTable }) {
  if (!table) {
    return (
      <p className="rounded-2xl bg-stone px-4 py-3 text-ink-soft">
        We have not measured this item yet. Contact us and we will measure it for you before you order.
      </p>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[22rem] text-left">
        <caption className="mb-2 text-left text-[0.9375rem] text-muted-foreground">Garment measurements in centimetres</caption>
        <thead>
          <tr className="border-b border-ink">
            <th scope="col" className="py-2 pr-4 font-semibold">
              Size
            </th>
            {table.columns.map((c) => (
              <th key={c.key} scope="col" className="py-2 pr-4 font-semibold">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r) => (
            <tr key={r.size} className="border-b border-line">
              <th scope="row" className="py-2 pr-4 font-medium">
                {r.size}
              </th>
              {r.values.map((v, i) => (
                <td key={i} className="py-2 pr-4 tabular-nums text-ink-soft">
                  {v == null ? <span aria-label="not measured">—</span> : v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
