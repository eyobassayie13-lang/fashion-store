import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export const aInput =
  "h-9 w-full border border-line bg-surface px-2.5 text-sm focus:border-ink focus:outline-none disabled:bg-stone";
export const aBtn = "inline-flex h-9 items-center justify-center gap-1.5 bg-ink px-4 text-xs font-semibold uppercase tracking-wider text-paper hover:bg-ink-soft disabled:opacity-50";
export const aBtnOutline = "inline-flex h-9 items-center justify-center gap-1.5 border border-ink px-4 text-xs font-semibold uppercase tracking-wider hover:bg-stone";
export const aBtnDanger = "inline-flex h-9 items-center justify-center gap-1.5 border border-danger px-4 text-xs font-semibold uppercase tracking-wider text-danger hover:bg-danger-soft";

export function PageHeader({ title, subtitle, actions, back }: { title: string; subtitle?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {back && (
          <Link href={back.href} className="text-xs text-muted hover:text-ink">
            ← {back.label}
          </Link>
        )}
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Flash({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  const ok = typeof sp.ok === "string" ? sp.ok : null;
  const error = typeof sp.error === "string" ? sp.error : null;
  if (!ok && !error) return null;
  return (
    <p role={error ? "alert" : "status"} className={`mb-5 px-4 py-3 text-sm ${error ? "bg-danger-soft text-danger" : "bg-success-soft text-success"}`}>
      {error ?? ok}
    </p>
  );
}

export function Card({ title, children, actions, className = "" }: { title?: string; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={`border border-line bg-surface ${className}`}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          {title && <h2 className="text-xs font-semibold uppercase tracking-wider">{title}</h2>}
          {actions}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function AField({ label, children, hint, className = "" }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={`block space-y-1 ${className}`}>
      <span className="block text-xs font-medium text-ink-soft">{label}</span>
      {children}
      {hint && <span className="block text-[0.7rem] text-muted">{hint}</span>}
    </label>
  );
}

export function AInput(props: ComponentProps<"input">) {
  return <input {...props} className={`${aInput} ${props.className ?? ""}`} />;
}
export function ASelect(props: ComponentProps<"select">) {
  return <select {...props} className={`${aInput} ${props.className ?? ""}`} />;
}
export function ATextarea(props: ComponentProps<"textarea">) {
  return <textarea {...props} className={`${aInput} h-auto py-2 ${props.className ?? ""}`} />;
}
export function ACheck({ label, ...props }: ComponentProps<"input"> & { label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" {...props} className="size-4 accent-ink" />
      {label}
    </label>
  );
}

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto border border-line bg-surface">
      <table className="w-full text-left text-sm [&_td]:px-3 [&_td]:py-2.5 [&_th]:px-3 [&_th]:py-2.5 [&_th]:text-xs [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-wider [&_th]:text-muted [&_thead_tr]:border-b [&_thead_tr]:border-line [&_tbody_tr]:border-b [&_tbody_tr]:border-line/70 [&_tbody_tr:last-child]:border-0">
        {children}
      </table>
    </div>
  );
}

const tones: Record<string, string> = {
  neutral: "bg-stone text-ink-soft",
  green: "bg-success-soft text-success",
  red: "bg-danger-soft text-danger",
  amber: "bg-warning-soft text-warning",
  ink: "bg-ink text-paper",
};
export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: keyof typeof tones }) {
  return <span className={`inline-block whitespace-nowrap px-1.5 py-0.5 text-[0.68rem] font-semibold uppercase tracking-wider ${tones[tone]}`}>{children}</span>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="border border-line bg-surface p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-[0.7rem] text-muted">{hint}</p>}
    </div>
  );
}

export function orderStatusTone(s: string): keyof typeof tones {
  if (["CANCELLED", "REFUNDED", "RETURNED"].includes(s)) return "red";
  if (["DELIVERED"].includes(s)) return "green";
  if (["PENDING_PAYMENT", "PAYMENT_PENDING", "RETURN_REQUESTED"].includes(s)) return "amber";
  return "neutral";
}
