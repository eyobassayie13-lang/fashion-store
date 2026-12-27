import type { ComponentProps, ReactNode } from "react";

export const inputClass =
  "block w-full h-13 rounded-2xl border-2 border-line bg-surface px-4 text-base text-ink placeholder:text-muted-foreground focus:border-ink focus:outline-none aria-[invalid=true]:border-danger";

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  optional,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[0.9375rem] font-semibold text-ink">
        {label}
        {optional && <span className="ml-1 font-normal text-muted-foreground">(optional)</span>}
      </label>
      {children}
      {hint && !error && <p className="text-sm text-muted-foreground">{hint}</p>}
      {error && (
        <p id={`${htmlFor}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({ className = "", error, ...props }: ComponentProps<"input"> & { error?: string }) {
  return (
    <input
      {...props}
      aria-invalid={error ? true : undefined}
      aria-describedby={error && props.id ? `${props.id}-error` : props["aria-describedby"]}
      className={`${inputClass} ${className}`}
    />
  );
}

export function Textarea({ className = "", error, ...props }: ComponentProps<"textarea"> & { error?: string }) {
  return (
    <textarea
      {...props}
      aria-invalid={error ? true : undefined}
      aria-describedby={error && props.id ? `${props.id}-error` : undefined}
      className={`${inputClass} h-auto min-h-24 py-3 ${className}`}
    />
  );
}

export function Select({ className = "", error, ...props }: ComponentProps<"select"> & { error?: string }) {
  return (
    <select
      {...props}
      aria-invalid={error ? true : undefined}
      aria-describedby={error && props.id ? `${props.id}-error` : undefined}
      className={`${inputClass} appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%23101a4a' fill='none' stroke-width='1.5'/%3E%3C/svg%3E")] bg-[length:12px_8px] bg-[right_0.9rem_center] bg-no-repeat pr-9 ${className}`}
    />
  );
}

export function Checkbox({ label, ...props }: ComponentProps<"input"> & { label: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm text-ink-soft">
      <input type="checkbox" {...props} className="mt-0.5 size-5 accent-ink" />
      <span>{label}</span>
    </label>
  );
}

export function FormMessage({ state }: { state?: { ok?: boolean; message?: string } }) {
  if (!state?.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={`rounded-2xl px-4 py-3 text-base ${state.ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}`}
    >
      {state.message}
    </p>
  );
}
