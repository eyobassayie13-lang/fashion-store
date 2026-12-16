"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, register } from "@/app/(store)/actions/auth";
import { Field, FormMessage, Input } from "@/components/ui/form";
import type { FormState } from "@/lib/validation";

const submitClass = "h-12 w-full bg-ink text-xs font-semibold uppercase tracking-[0.14em] text-paper hover:bg-ink-soft disabled:opacity-50";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state.message ? { ok: false, message: state.message } : undefined} />
      <Field label="Phone number or email" htmlFor="identifier" error={e.identifier}>
        <Input id="identifier" name="identifier" autoComplete="username" defaultValue={state.values?.identifier} error={e.identifier} required />
      </Field>
      <Field label="Password" htmlFor="password" error={e.password}>
        <Input id="password" name="password" type="password" autoComplete="current-password" error={e.password} required />
      </Field>
      <button type="submit" disabled={pending} className={submitClass}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <p className="text-center text-sm text-muted">
        New here?{" "}
        <Link href={`/register?next=${encodeURIComponent(next)}`} className="text-ink underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(register, {});
  const e = state.errors ?? {};
  const v = state.values ?? {};
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state.message ? { ok: false, message: state.message } : undefined} />
      <Field label="Full name" htmlFor="name" error={e.name}>
        <Input id="name" name="name" autoComplete="name" defaultValue={v.name} error={e.name} required />
      </Field>
      <Field label="Phone number" htmlFor="phone" error={e.phone} hint="You will sign in with this number.">
        <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="09xx xxx xxx" defaultValue={v.phone} error={e.phone} required />
      </Field>
      <Field label="Email" htmlFor="email" error={e.email} optional>
        <Input id="email" name="email" type="email" autoComplete="email" defaultValue={v.email} error={e.email} />
      </Field>
      <Field label="Password" htmlFor="password" error={e.password} hint="At least 8 characters.">
        <Input id="password" name="password" type="password" autoComplete="new-password" error={e.password} required />
      </Field>
      <Field label="Confirm password" htmlFor="confirmPassword" error={e.confirmPassword}>
        <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" error={e.confirmPassword} required />
      </Field>
      <button type="submit" disabled={pending} className={submitClass}>
        {pending ? "Creating account…" : "Create account"}
      </button>
      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-ink underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </form>
  );
}
