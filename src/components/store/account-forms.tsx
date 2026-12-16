"use client";

import { useActionState, useState } from "react";
import { changePassword, requestReturn, saveAddress, updateProfile } from "@/app/(store)/actions/account";
import { Checkbox, Field, FormMessage, Input, Select, Textarea } from "@/components/ui/form";
import type { FormState } from "@/lib/validation";

const btn = "h-11 bg-ink px-6 text-xs font-semibold uppercase tracking-wider text-paper hover:bg-ink-soft disabled:opacity-50";

export function ProfileForm({ name, email, phone }: { name: string; email: string; phone: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, {});
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <Field label="Full name" htmlFor="name" error={e.name}>
        <Input id="name" name="name" defaultValue={name} autoComplete="name" error={e.name} required />
      </Field>
      <Field label="Phone number" htmlFor="phone-ro" hint="Contact us to change the number you sign in with.">
        <Input id="phone-ro" value={phone} readOnly className="bg-stone/50" />
      </Field>
      <Field label="Email" htmlFor="email" error={e.email} optional>
        <Input id="email" name="email" type="email" defaultValue={email} autoComplete="email" error={e.email} />
      </Field>
      <FormMessage state={state} />
      <button type="submit" disabled={pending} className={btn}>
        {pending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePassword, {});
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <Field label="Current password" htmlFor="current" error={e.current}>
        <Input id="current" name="current" type="password" autoComplete="current-password" error={e.current} required />
      </Field>
      <Field label="New password" htmlFor="next-pw" error={e.next} hint="At least 8 characters. You will be signed out on all devices.">
        <Input id="next-pw" name="next" type="password" autoComplete="new-password" error={e.next} required />
      </Field>
      <Field label="Confirm new password" htmlFor="confirm" error={e.confirm}>
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" error={e.confirm} required />
      </Field>
      <FormMessage state={state} />
      <button type="submit" disabled={pending} className={btn}>
        {pending ? "Updating…" : "Change password"}
      </button>
    </form>
  );
}

export type AddressValues = {
  id?: string;
  label?: string | null;
  recipient: string;
  phone: string;
  city: string;
  subcity: string;
  addressLine: string;
  instructions?: string | null;
  isDefault?: boolean;
};

export function AddressForm({ address, subcities, onDone }: { address?: AddressValues; subcities: string[]; onDone?: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev: FormState, fd: FormData) => {
    const r = await saveAddress(prev, fd);
    if (r.ok) onDone?.();
    return r;
  }, {});
  const e = state.errors ?? {};
  const v = (k: keyof AddressValues) => state.values?.[k] ?? (address?.[k] as string | undefined) ?? "";
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2" noValidate>
      {address?.id && <input type="hidden" name="id" value={address.id} />}
      <Field label="Label" htmlFor="label" optional hint="e.g. Home, Office">
        <Input id="label" name="label" defaultValue={v("label")} />
      </Field>
      <Field label="Recipient" htmlFor="recipient" error={e.recipient}>
        <Input id="recipient" name="recipient" defaultValue={v("recipient")} autoComplete="name" error={e.recipient} required />
      </Field>
      <Field label="Phone" htmlFor="addr-phone" error={e.phone}>
        <Input id="addr-phone" name="phone" type="tel" defaultValue={v("phone")} autoComplete="tel" error={e.phone} required />
      </Field>
      <Field label="City" htmlFor="addr-city" error={e.city}>
        <Input id="addr-city" name="city" defaultValue={v("city") || "Addis Ababa"} error={e.city} required />
      </Field>
      <Field label="Sub-city / area" htmlFor="subcity" error={e.subcity}>
        <Select id="subcity" name="subcity" defaultValue={v("subcity")} error={e.subcity} required>
          <option value="">Choose</option>
          {subcities.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
      </Field>
      <div className="sm:col-span-2">
        <Field label="Detailed address" htmlFor="addressLine" error={e.addressLine}>
          <Textarea id="addressLine" name="addressLine" rows={2} defaultValue={v("addressLine")} error={e.addressLine} required />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="Delivery instructions" htmlFor="instructions" optional>
          <Input id="instructions" name="instructions" defaultValue={v("instructions")} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Checkbox name="isDefault" label="Use as my default address" defaultChecked={address?.isDefault} />
      </div>
      <div className="sm:col-span-2">
        <FormMessage state={state} />
        <button type="submit" disabled={pending} className={`${btn} mt-2`}>
          {pending ? "Saving…" : "Save address"}
        </button>
      </div>
    </form>
  );
}

export function ReturnRequestForm({
  items,
  exchangesEnabled,
  refundsEnabled,
}: {
  items: { id: string; label: string; maxQuantity: number; sizes: string[] }[];
  exchangesEnabled: boolean;
  refundsEnabled: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestReturn, {});
  const [type, setType] = useState(exchangesEnabled ? "EXCHANGE" : "RETURN");
  const [itemId, setItemId] = useState(items[0]?.id ?? "");
  const item = items.find((i) => i.id === itemId);
  const e = state.errors ?? {};
  if (state.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="space-y-4" noValidate>
      <Field label="Item" htmlFor="orderItemId">
        <Select id="orderItemId" name="orderItemId" value={itemId} onChange={(ev) => setItemId(ev.target.value)}>
          {items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.label}
            </option>
          ))}
        </Select>
      </Field>
      <fieldset>
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-soft">I would like</legend>
        <div className="flex gap-2">
          {exchangesEnabled && (
            <label className="flex-1 cursor-pointer">
              <input type="radio" name="type" value="EXCHANGE" checked={type === "EXCHANGE"} onChange={() => setType("EXCHANGE")} className="peer sr-only" />
              <span className="grid h-11 place-items-center border border-line text-sm peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper">An exchange</span>
            </label>
          )}
          {refundsEnabled && (
            <label className="flex-1 cursor-pointer">
              <input type="radio" name="type" value="RETURN" checked={type === "RETURN"} onChange={() => setType("RETURN")} className="peer sr-only" />
              <span className="grid h-11 place-items-center border border-line text-sm peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper">A return</span>
            </label>
          )}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Quantity" htmlFor="rq-qty" error={e.quantity}>
          <Select id="rq-qty" name="quantity" defaultValue="1">
            {Array.from({ length: item?.maxQuantity ?? 1 }, (_, i) => (
              <option key={i + 1}>{i + 1}</option>
            ))}
          </Select>
        </Field>
        {type === "EXCHANGE" && (
          <Field label="New size" htmlFor="exchangeSize" optional>
            <Select id="exchangeSize" name="exchangeSize" defaultValue="">
              <option value="">Same size</option>
              {item?.sizes.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </Field>
        )}
      </div>
      <Field label="Reason" htmlFor="reason" error={e.reason}>
        <Textarea id="reason" name="reason" rows={3} error={e.reason} required placeholder="e.g. too small across the shoulders" />
      </Field>
      <FormMessage state={state} />
      <button type="submit" disabled={pending} className={btn}>
        {pending ? "Sending…" : "Send request"}
      </button>
    </form>
  );
}
