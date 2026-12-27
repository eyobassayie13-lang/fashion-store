"use client";

import { useActionState } from "react";
import { applyDiscountCode, type CartActionState } from "@/app/(store)/actions/cart";

export function DiscountForm({
  applied,
  message,
  onRemove,
}: {
  applied: string | null;
  message: string | null;
  onRemove: () => Promise<void>;
}) {
  const [state, action, pending] = useActionState<CartActionState, FormData>(applyDiscountCode, null);

  if (applied) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-stone px-4 py-3">
        <span>
          Code <strong>{applied}</strong>
          {message && <span className="mt-0.5 block mt-2 font-semibold text-brand">{message}</span>}
        </span>
        <form action={onRemove}>
          <button type="submit" className="link-quiet py-1 font-semibold">
            Remove
          </button>
        </form>
      </div>
    );
  }
  return (
    <form action={action}>
      <label htmlFor="discount-code" className="mb-1.5 block font-semibold">
        Discount code
      </label>
      <div className="flex gap-2">
        <input
          id="discount-code"
          name="code"
          autoComplete="off"
          className="h-13 min-w-0 flex-1 rounded-2xl border-2 border-line bg-surface px-4 uppercase"
        />
        <button type="submit" disabled={pending} className="h-13 rounded-2xl border-2 border-line px-4 font-semibold hover:border-ink disabled:opacity-50">
          Apply
        </button>
      </div>
      {state && !state.ok && (
        <p role="alert" className="mt-2 font-semibold text-brand">
          {state.message}
        </p>
      )}
    </form>
  );
}
