"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { submitCheckout } from "@/app/(store)/actions/checkout";
import { Checkbox, Field, FormMessage, Input, Select, Textarea } from "@/components/ui/form";
import { ProductImageFrame } from "./product-card";
import { formatETB } from "@/lib/format";
import type { FormState } from "@/lib/validation";

type Zone = { id: string; label: string; feeCents: number; freeThresholdCents: number | null; estimate: string };
type Line = { id: string; name: string; size: string; color: string; quantity: number; lineTotalCents: number; image: { url: string; alt: string } | null };

export function CheckoutForm({
  idempotencyKey,
  signedIn,
  defaults,
  zones,
  payments,
  cart,
}: {
  idempotencyKey: string;
  signedIn: boolean;
  defaults: Record<string, string>;
  zones: Zone[];
  payments: { method: string; label: string; description: string }[];
  cart: { lines: Line[]; subtotalCents: number; discountCents: number; discountCode: string | null };
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitCheckout, {});
  const v = (k: string) => state.values?.[k] ?? defaults[k] ?? "";
  const e = state.errors ?? {};
  const [zoneId, setZoneId] = useState(v("deliveryZoneId"));
  const zone = zones.find((z) => z.id === zoneId);

  // Display only: the server recalculates every amount when the order is placed.
  const merchandise = cart.subtotalCents - cart.discountCents;
  const fee = zone ? (zone.freeThresholdCents != null && merchandise >= zone.freeThresholdCents ? 0 : zone.feeCents) : null;
  const total = merchandise + (fee ?? 0);

  return (
    <form action={action} className="mt-8 grid gap-10 lg:grid-cols-12" noValidate>
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="expectedSubtotalCents" value={cart.subtotalCents} />

      <div className="space-y-10 lg:col-span-7">
        {state.message && <FormMessage state={{ ok: false, message: state.message }} />}

        <Step n={1} title="Contact">
          {!signedIn && (
            <p className="text-sm text-muted">
              Have an account?{" "}
              <Link href="/login?next=/checkout" className="text-ink underline underline-offset-4">
                Sign in
              </Link>{" "}
              to track this order later. Or continue as a guest.
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="customerName" error={e.customerName}>
              <Input id="customerName" name="customerName" autoComplete="name" defaultValue={v("customerName")} error={e.customerName} required />
            </Field>
            <Field label="Phone number" htmlFor="phone" error={e.phone} hint="We call or text to arrange delivery.">
              <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="09xx xxx xxx" defaultValue={v("phone")} error={e.phone} required />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Email" htmlFor="email" error={e.email} optional hint="For your order confirmation, if you have one.">
                <Input id="email" name="email" type="email" autoComplete="email" defaultValue={v("email")} error={e.email} />
              </Field>
            </div>
          </div>
        </Step>

        <Step n={2} title="Delivery">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="City" htmlFor="city">
              <Input id="city" value="Addis Ababa" readOnly aria-readonly className="bg-stone/50" />
            </Field>
            <Field label="Sub-city / area" htmlFor="deliveryZoneId" error={e.deliveryZoneId}>
              <Select id="deliveryZoneId" name="deliveryZoneId" value={zoneId} onChange={(ev) => setZoneId(ev.target.value)} error={e.deliveryZoneId} required>
                <option value="">Choose your area</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.label}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Detailed address" htmlFor="addressLine" error={e.addressLine} hint="Street, building, house number or a nearby landmark.">
                <Textarea id="addressLine" name="addressLine" rows={2} autoComplete="street-address" defaultValue={v("addressLine")} error={e.addressLine} required />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Delivery instructions" htmlFor="deliveryInstructions" optional>
                <Input id="deliveryInstructions" name="deliveryInstructions" defaultValue={v("deliveryInstructions")} placeholder="e.g. call when you reach the gate" />
              </Field>
            </div>
          </div>
          {zone && (
            <p className="bg-stone px-4 py-3 text-sm">
              Delivery to {zone.label}: <strong>{fee === 0 ? "Free" : formatETB(fee ?? 0)}</strong> · {zone.estimate}
            </p>
          )}
          {signedIn && <Checkbox name="saveAddress" label="Save this address to my account" />}
        </Step>

        <Step n={3} title="Payment">
          {payments.length === 0 ? (
            <p className="bg-danger-soft px-4 py-3 text-sm text-danger">No payment method is available right now. Please contact us to order.</p>
          ) : (
            <fieldset>
              <legend className="sr-only">Payment method</legend>
              <div className="space-y-2">
                {payments.map((p) => (
                  <label key={p.method} className="flex cursor-pointer items-start gap-3 border border-line bg-surface p-4 has-[:checked]:border-ink">
                    <input type="radio" name="paymentMethod" value={p.method} defaultChecked={(v("paymentMethod") || payments[0].method) === p.method} className="mt-1 size-4 accent-ink" />
                    <span>
                      <span className="block text-sm font-semibold">{p.label}</span>
                      <span className="mt-0.5 block text-sm text-muted">{p.description}</span>
                    </span>
                  </label>
                ))}
              </div>
              {e.paymentMethod && <p className="mt-2 text-xs text-danger">{e.paymentMethod}</p>}
            </fieldset>
          )}
          <Field label="Order notes" htmlFor="customerNotes" optional>
            <Textarea id="customerNotes" name="customerNotes" rows={2} defaultValue={v("customerNotes")} />
          </Field>
        </Step>
      </div>

      <aside className="lg:col-span-5" aria-label="Order summary">
        <div className="bg-surface p-6 lg:sticky lg:top-32">
          <h2 className="text-xs font-semibold uppercase tracking-wider">In your bag</h2>
          <ul className="mt-4 max-h-80 space-y-4 overflow-y-auto">
            {cart.lines.map((l) => (
              <li key={l.id} className="flex gap-3">
                <div className="w-16 shrink-0">
                  <ProductImageFrame src={l.image?.url} alt={l.image?.alt || l.name} sizes="4rem" />
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="line-clamp-2">{l.name}</p>
                  <p className="text-xs text-muted">
                    {l.color} · {l.size} · Qty {l.quantity}
                  </p>
                </div>
                <p className="text-sm tabular-nums">{formatETB(l.lineTotalCents)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd className="tabular-nums">{formatETB(cart.subtotalCents)}</dd>
            </div>
            {cart.discountCents > 0 && (
              <div className="flex justify-between text-success">
                <dt>Discount ({cart.discountCode})</dt>
                <dd className="tabular-nums">−{formatETB(cart.discountCents)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt>Delivery</dt>
              <dd className="tabular-nums">{fee == null ? <span className="text-muted">Choose your area</span> : fee === 0 ? "Free" : formatETB(fee)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatETB(total)}</dd>
            </div>
          </dl>
          <button
            type="submit"
            disabled={pending || payments.length === 0}
            className="mt-6 h-13 w-full bg-ink text-xs font-semibold uppercase tracking-[0.14em] text-paper hover:bg-ink-soft disabled:opacity-50"
          >
            {pending ? "Placing order…" : "Place order"}
          </button>
          <p className="mt-3 text-xs text-muted">
            By placing your order you agree to our{" "}
            <Link href="/pages/terms" className="underline">
              terms
            </Link>{" "}
            and{" "}
            <Link href="/pages/returns" className="underline">
              returns policy
            </Link>
            .
          </p>
        </div>
      </aside>
    </form>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-5" aria-labelledby={`step-${n}`}>
      <h2 id={`step-${n}`} className="flex items-center gap-3 text-sm font-semibold uppercase tracking-wider">
        <span className="grid size-7 place-items-center rounded-full bg-ink text-xs text-paper">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}
