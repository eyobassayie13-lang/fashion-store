"use client";

import { useActionState } from "react";
import { submitReview } from "@/app/(store)/actions/account";
import { Field, FormMessage, Input, Select, Textarea } from "@/components/ui/form";
import type { FormState } from "@/lib/validation";

export function ReviewForm({ productId, sizes }: { productId: string; sizes: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitReview, {});
  if (state.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="space-y-4 bg-surface p-5">
      <p className="text-sm font-semibold">Write a review</p>
      <input type="hidden" name="productId" value={productId} />
      <fieldset>
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-soft">Rating</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer">
              <input type="radio" name="rating" value={n} required className="peer sr-only" />
              <span className="grid size-10 place-items-center border border-line text-sm peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline peer-focus-visible:outline-2">
                {n}
              </span>
            </label>
          ))}
        </div>
        {state.errors?.rating && <p className="mt-1 text-xs text-danger">{state.errors.rating}</p>}
      </fieldset>
      <Field label="Title" htmlFor="review-title" optional>
        <Input id="review-title" name="title" maxLength={120} />
      </Field>
      <Field label="Your review" htmlFor="review-body" error={state.errors?.body}>
        <Textarea id="review-body" name="body" required minLength={10} maxLength={2000} error={state.errors?.body} />
      </Field>
      <Field label="Size you bought" htmlFor="review-size" optional>
        <Select id="review-size" name="sizeWorn" defaultValue="">
          <option value="">—</option>
          {sizes.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
      </Field>
      <FormMessage state={state} />
      <button type="submit" disabled={pending} className="h-11 w-full bg-ink text-xs font-semibold uppercase tracking-wider text-paper disabled:opacity-50">
        {pending ? "Sending…" : "Submit review"}
      </button>
    </form>
  );
}
