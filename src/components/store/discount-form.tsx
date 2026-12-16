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
      <div className="flex items-center justify-between gap-3 bg-stone px-3 py-2.5 text-sm">
        <span>
          Code <strong>{applied}</strong>
          {message && <span className="mt-0.5 block text-xs text-danger">{message}</span>}
        </span>
        <form action={onRemove}>
          <button type="submit" className="text-xs underline underline-offset-4">
            Remove
          </button>
        </form>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-1.5">
      <label htmlFor="discount-code" className="block text-xs text-muted">
        Discount code
      </label>
      <div className="flex gap-2">
        <input
          id="discount-code"
          name="code"
          autoComplete="off"
          className="h-10 min-w-0 flex-1 border border-line bg-surface px-3 text-sm uppercase focus:border-ink focus:outline-none"
        />
        <button type="submit" disabled={pending} className="h-10 border border-ink px-3 text-xs font-semibold uppercase disabled:opacity-50">
          Apply
        </button>
      </div>
      {state && !state.ok && (
        <p role="alert" className="text-xs text-danger">
          {state.message}
        </p>
      )}
    </form>
  );
}
