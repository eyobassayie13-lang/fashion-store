"use client";

import { useFormStatus } from "react-dom";
import { removeCartItem, updateCartQuantity } from "@/app/(store)/actions/cart";
import { MinusIcon, PlusIcon } from "@/components/ui/icons";
import type { CartLine } from "@/server/cart";

const MAX = 10;

/** Plain forms, so the bag page also works before the page's JavaScript has loaded. */
export function QuantityControl({ line }: { line: CartLine }) {
  return (
    <div role="group" className="flex items-center rounded-2xl bg-stone" aria-label={`Quantity for ${line.name}`}>
      <Step line={line} to={line.quantity - 1} label="Decrease quantity">
        <MinusIcon size={18} />
      </Step>
      <span className="w-6 text-center font-semibold tabular-nums" aria-live="polite">
        {line.quantity}
      </span>
      <Step line={line} to={line.quantity + 1} label="Increase quantity" disabled={line.quantity >= Math.min(line.available, MAX)}>
        <PlusIcon size={18} />
      </Step>
    </div>
  );
}

function Step({ line, to, label, disabled, children }: { line: CartLine; to: number; label: string; disabled?: boolean; children: React.ReactNode }) {
  return (
    <form action={updateCartQuantity}>
      <input type="hidden" name="itemId" value={line.id} />
      <input type="hidden" name="quantity" value={to} />
      <Submit aria-label={label} disabled={disabled} className="grid size-11 place-items-center rounded-2xl hover:bg-line disabled:opacity-35">
        {children}
      </Submit>
    </form>
  );
}

export function RemoveLine({ line }: { line: CartLine }) {
  return (
    <form action={removeCartItem}>
      <input type="hidden" name="itemId" value={line.id} />
      <Submit aria-label={`Remove ${line.name}`} className="link-quiet py-2 text-[0.9375rem] hover:text-danger disabled:opacity-50">
        Remove
      </Submit>
    </form>
  );
}

function Submit({ disabled, ...props }: React.ComponentProps<"button">) {
  const { pending } = useFormStatus();
  return <button type="submit" {...props} disabled={disabled || pending} />;
}
