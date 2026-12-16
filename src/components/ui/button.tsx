import Link from "next/link";
import type { ComponentProps } from "react";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "link";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 font-medium tracking-wide transition-colors disabled:cursor-not-allowed disabled:opacity-45 select-none";
const variants: Record<Variant, string> = {
  primary: "bg-ink text-paper hover:bg-ink-soft",
  secondary: "bg-paper text-ink hover:bg-stone",
  outline: "border border-ink text-ink hover:bg-ink hover:text-paper",
  ghost: "text-ink hover:bg-stone",
  danger: "bg-danger text-white hover:opacity-90",
  link: "text-ink underline underline-offset-4 decoration-1 hover:decoration-2 px-0",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-xs uppercase",
  md: "h-11 px-6 text-xs uppercase",
  lg: "h-13 px-8 text-sm uppercase",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = "") {
  return [base, variants[variant], variant === "link" ? "text-sm" : sizes[size], extra].join(" ");
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button {...props} className={buttonClass(variant, size, className)} />;
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link {...props} className={buttonClass(variant, size, className)} />;
}
