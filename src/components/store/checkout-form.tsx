"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { submitCheckout } from "@/app/(store)/actions/checkout";
import { Checkbox, Field, FormMessage, Input, Select, Textarea } from "@/components/ui/form";
import { ProductImageFrame } from "./product-card";
import { formatBirr, sizeText } from "@/lib/format";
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
  children,
}: {
  idempotencyKey: string;
  signedIn: boolean;
  defaults: Record<string, string>;
  zones: Zone[];
  payments: { method: string; label: string; description: string }[];
  cart: { lines: Line[]; subtotalCents: number; discountCents: number; discountCode: string | null };
  /** Page heading and notices, shown above the first step. */
  children?: React.ReactNode;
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
    <form action={action} className="lg:grid lg:min-h-[calc(100svh-7rem)] lg:grid-cols-[minmax(0,1fr)_30rem]" noValidate>
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="expectedSubtotalCents" value={cart.subtotalCents} />

      <div className="flex flex-col gap-10 px-5 pb-10 pt-6 lg:px-10 lg:pt-10">
        {children}
        {state.message && <FormMessage state={{ ok: false, message: state.message }} />}

        <Step n={1} title="Contact">
          {!signedIn && (
            <p className="text-ink-soft">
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
            <p className="rounded-2xl bg-mist px-4 py-3">
              Delivery to {zone.label}: <strong>{fee === 0 ? "Free" : formatBirr(fee ?? 0)}</strong>, {zone.estimate}
            </p>
          )}
          {signedIn && <Checkbox name="saveAddress" label="Save this address to my account" />}
        </Step>

        <Step n={3} title="Payment">
          {payments.length === 0 ? (
            <p className="rounded-2xl bg-danger-soft px-4 py-3 text-danger">No payment method is available right now. Please contact us to order.</p>
          ) : (
            <fieldset>
              <legend className="sr-only">Payment method</legend>
              <div className="space-y-2">
                {payments.map((p) => (
                  <label key={p.method} className="flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-line bg-surface p-4 has-[:checked]:border-ink has-[:checked]:bg-stone">
                    <input type="radio" name="paymentMethod" value={p.method} defaultChecked={(v("paymentMethod") || payments[0].method) === p.method} className="mt-0.5 size-5 accent-ink" />
                    <span>
                      <span className="block text-lg font-semibold leading-tight">{p.label}</span>
                      <span className="mt-0.5 block text-ink-soft">{p.description}</span>
                    </span>
                  </label>
                ))}
              </div>
              {e.paymentMethod && <p className="mt-2 text-[0.9375rem] text-danger">{e.paymentMethod}</p>}
            </fieldset>
          )}
          <Field label="Order notes" htmlFor="customerNotes" optional>
            <Textarea id="customerNotes" name="customerNotes" rows={2} defaultValue={v("customerNotes")} />
          </Field>
        </Step>
      </div>

      <aside className="on-ink" aria-label="Order summary">
        <div className="px-5 py-8 lg:sticky lg:top-19 lg:px-8">
          <h2 className="display display-s">In your bag</h2>
          <ul className="mt-4 flex flex-col gap-4">
            {cart.lines.map((l) => (
              <li key={l.id} className="flex gap-3">
                <div className="w-16 shrink-0 overflow-hidden rounded-xl">
                  <ProductImageFrame src={l.image?.url} alt={l.image?.alt || l.name} sizes="4rem" />
                </div>
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="line-clamp-2">{l.name}</p>
                  <p className="mt-1 text-muted-foreground">
                    {l.color}, {sizeText(l.size)}, {l.quantity} {l.quantity === 1 ? "piece" : "pieces"}
                  </p>
                </div>
                <p className="tabular-nums">{formatBirr(l.lineTotalCents)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-6 flex flex-col gap-2 border-t border-line pt-5 text-lg">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd className="tabular-nums">{formatBirr(cart.subtotalCents)}</dd>
            </div>
            {cart.discountCents > 0 && (
              <div className="flex justify-between text-brand">
                <dt>Discount ({cart.discountCode})</dt>
                <dd className="tabular-nums">−{formatBirr(cart.discountCents)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt>Delivery</dt>
              <dd className="tabular-nums">{fee == null ? <span className="text-muted-foreground">Choose your area</span> : fee === 0 ? "Free" : formatBirr(fee)}</dd>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <dt>Total</dt>
              <dd className="display display-m tabular-nums">{formatBirr(total)}</dd>
            </div>
          </dl>
          <button
            type="submit"
            disabled={pending || payments.length === 0}
            className="mt-6 h-15 w-full rounded-2xl bg-ink text-xl font-semibold text-paper transition-[background-color,scale] duration-200 hover:bg-ink-soft active:scale-[0.98] disabled:opacity-50"
          >
            {pending ? "Placing order…" : "Place order"}
          </button>
          <p className="mt-3 text-[0.9375rem] text-muted-foreground">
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
    <section className="flex flex-col gap-4" aria-labelledby={`step-${n}`}>
      <h2 id={`step-${n}`} className="display display-m">
        {title}
      </h2>
      {children}
    </section>
  );
}
