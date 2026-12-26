"use client";

import Link from "next/link";
import { useActionState, useMemo, useRef, useState } from "react";
import { addToCart, type CartActionState } from "@/app/(store)/actions/cart";
import { formatETB } from "@/lib/format";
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
  const [state, formAction, pending] = useActionState<CartActionState, FormData>(addToCart, null);
  const [tried, setTried] = useState(false);
  const guideRef = useRef<HTMLDialogElement>(null);
  const allSoldOut = variants.every((v) => v.available === 0);

  return (
    <div>
      {colors.length > 0 && (
        <fieldset className="mt-8">
          <legend className="text-xs font-semibold uppercase tracking-wider">
            Colour: <span className="font-normal normal-case tracking-normal text-ink-soft">{color}</span>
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
                  className={`flex h-10 items-center gap-2 border px-3 text-sm peer-checked:border-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 ${
                    c.available ? "border-line" : "border-line text-muted line-through"
                  }`}
                >
                  <span className="size-4 rounded-full border border-line" style={{ background: c.hex ?? "var(--stone)" }} aria-hidden="true" />
                  {c.name}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="mt-7">
        <div className="flex items-center justify-between">
          <legend className="text-xs font-semibold uppercase tracking-wider">
            Size{size && <span className="font-normal normal-case tracking-normal text-ink-soft">: {size}</span>}
          </legend>
          {sizeGuide && (
            <button type="button" onClick={() => guideRef.current?.showModal()} className="inline-flex items-center gap-1.5 text-xs underline underline-offset-4">
              <RulerIcon width={16} height={16} /> Size guide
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
                className={`grid h-11 place-items-center border text-sm peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 ${
                  v.available ? "border-line hover:border-ink" : "border-line bg-stone/60 text-muted line-through"
                }`}
              >
                {v.size}
                <span className="sr-only">{v.available ? "" : " (sold out)"}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="mt-3 min-h-5 text-sm" aria-live="polite">
          {tried && !selected && <span className="text-danger">Please select a size.</span>}
          {!demo && selected?.lowStock && <span className="text-accent">Only {selected.available} left in this size.</span>}
        </p>
        {fitDescription && <p className="text-sm text-ink-soft">{fitDescription}</p>}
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
        {conceptNote && <p className="mb-4 border-l-2 border-accent bg-accent-soft/60 px-4 py-3 text-[0.82rem] leading-relaxed text-ink-soft">{conceptNote}</p>}
        <input type="hidden" name="variantId" value={selected?.id ?? ""} />
        <input type="hidden" name="quantity" value="1" />
        <button
          type="submit"
          disabled={pending || allSoldOut || (selected != null && selected.available === 0)}
          className="h-14 w-full bg-ink text-[0.72rem] font-medium uppercase tracking-[0.2em] text-paper hover:bg-ink-soft disabled:opacity-45"
        >
          {allSoldOut ? "Sold out" : pending ? "Adding…" : demo ? "Add to bag · sandbox" : "Add to bag"}
        </button>
        {state && (
          <p role="status" className={`mt-3 flex items-center justify-between gap-3 px-4 py-3 text-sm ${state.ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}`}>
            <span>{state.message}</span>
            {state.ok && (
              <Link href="/cart" className="shrink-0 font-semibold underline underline-offset-4">
                View bag
              </Link>
            )}
          </p>
        )}
      </form>

      {/* Mobile sticky purchase bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-muted">{name}</p>
          <p className="text-sm font-semibold">
            {formatETB(priceCents)}
            {size && <span className="font-normal text-muted"> · {size}</span>}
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
          <button type="submit" disabled={pending || allSoldOut} className="h-11 bg-ink px-5 text-[0.68rem] font-medium uppercase tracking-[0.16em] text-paper disabled:opacity-45">
            {allSoldOut ? "Sold out" : pending ? "Adding…" : "Add to bag"}
          </button>
        </form>
      </div>

      <dialog ref={guideRef} aria-labelledby="size-guide-title" className="m-auto w-[min(40rem,94vw)] bg-paper p-0 text-ink">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id="size-guide-title" className="display text-2xl">
            Size guide
          </h2>
          <button type="button" onClick={() => guideRef.current?.close()} className="text-sm underline underline-offset-4">
            Close
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-5 py-5">
          <SizeTable table={measurements} />
          {demo && <p className="mt-3 text-xs text-muted">Sample measurements for demonstration.</p>}
          <h3 className="mt-6 text-xs font-semibold uppercase tracking-wider">How we measure</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Measurements are taken from the garment itself, laid flat, in centimetres. Chest, waist and hip are measured across the
            front and doubled. Length is measured from the highest point of the shoulder (or the waistband) to the hem. Compare
            them with a similar piece you own that fits you well.
          </p>
        </div>
      </dialog>
    </div>
  );
}

export function SizeTable({ table }: { table: MeasurementTable }) {
  if (!table) {
    return (
      <p className="bg-stone px-4 py-3 text-sm text-ink-soft">
        We have not measured this item yet. Contact us and we will measure it for you before you order.
      </p>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[22rem] text-left text-sm">
        <caption className="mb-2 text-left text-xs text-muted">Garment measurements in centimetres</caption>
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
