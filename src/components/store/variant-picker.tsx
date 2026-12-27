"use client";

import { useId, useState } from "react";
import type { PieceVariant } from "@/server/catalog";

/** The variant to start with: only when there is nothing to choose (one size, one colour). */
export function onlyVariant(variants: PieceVariant[]): string | null {
  return variants.length === 1 && variants[0].available ? variants[0].id : null;
}

/** Colour (when there is more than one) and size, as buttons. Picks exactly one variant. */
export function VariantPicker({
  label,
  variants,
  value,
  onChange,
}: {
  /** Names the group for screen readers, usually the piece. */
  label: string;
  variants: PieceVariant[];
  value: string | null;
  onChange: (variantId: string | null) => void;
}) {
  const id = useId();
  const colors = [...new Map(variants.map((v) => [v.color, v])).values()];
  const [color, setColor] = useState(() => variants.find((v) => v.id === value)?.color ?? variants.find((v) => v.available)?.color ?? colors[0]?.color);
  const sizes = variants.filter((v) => v.color === color);
  const size = variants.find((v) => v.id === value)?.size;

  return (
    <div className="flex flex-col gap-2.5">
      {colors.length > 1 && (
        <fieldset>
          <legend className="sr-only">Colour for {label}</legend>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => (
              <label key={c.color} className="cursor-pointer">
                <input
                  type="radio"
                  name={`${id}-color`}
                  checked={color === c.color}
                  onChange={() => {
                    setColor(c.color);
                    onChange(variants.find((v) => v.color === c.color && v.size === size && v.available)?.id ?? null);
                  }}
                  className="peer sr-only"
                />
                <span className="flex h-11 items-center gap-2 rounded-xl border-2 border-line px-3 font-semibold peer-checked:border-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
                  <span className="size-4.5 rounded-full border border-ink/25" style={{ background: c.hex ?? "var(--stone)" }} aria-hidden="true" />
                  {c.color}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend className="sr-only">Size for {label}</legend>
        <div className="flex flex-wrap gap-2">
          {sizes.map((v) => (
            <label key={v.id} className={v.available ? "cursor-pointer" : "cursor-not-allowed"}>
              <input type="radio" name={`${id}-size`} checked={value === v.id} disabled={!v.available} onChange={() => onChange(v.id)} className="peer sr-only" />
              <span
                className={`grid h-11 min-w-12 place-items-center rounded-xl border-2 px-3 font-semibold peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand ${
                  v.available ? "border-line hover:border-ink" : "border-transparent bg-stone text-muted-foreground line-through"
                }`}
              >
                {v.size}
                {!v.available && <span className="sr-only"> (sold out)</span>}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
