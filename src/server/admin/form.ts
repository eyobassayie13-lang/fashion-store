import "server-only";
import { redirect } from "next/navigation";
import { parseBirrToCents } from "@/lib/format";

/** Small, strict readers for admin FormData. Every admin action still validates its own rules. */
export const f = {
  str(fd: FormData, key: string, max = 2000): string {
    const v = fd.get(key);
    return typeof v === "string" ? v.trim().slice(0, max) : "";
  },
  opt(fd: FormData, key: string, max = 2000): string | null {
    const v = f.str(fd, key, max);
    return v === "" ? null : v;
  },
  bool(fd: FormData, key: string): boolean {
    const v = fd.get(key);
    return v === "on" || v === "true" || v === "1";
  },
  int(fd: FormData, key: string): number | null {
    const v = f.str(fd, key, 20);
    if (v === "" || !/^-?\d+$/.test(v)) return null;
    return Number(v);
  },
  num(fd: FormData, key: string): number | null {
    const v = f.str(fd, key, 20);
    if (v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  },
  birr(fd: FormData, key: string): number | null {
    return parseBirrToCents(f.str(fd, key, 30));
  },
  /** "12.5" percent → 1250 basis points */
  percentToBps(fd: FormData, key: string): number | null {
    const n = f.num(fd, key);
    return n == null ? null : Math.round(n * 100);
  },
  date(fd: FormData, key: string): Date | null {
    const v = f.str(fd, key, 30);
    if (!v) return null;
    // Dates entered in the admin are Addis Ababa calendar days (UTC+3, no DST).
    const d = new Date(/T/.test(v) ? `${v}:00+03:00` : `${v}T00:00:00+03:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  },
  all(fd: FormData, key: string): string[] {
    return fd.getAll(key).filter((v): v is string => typeof v === "string" && v !== "");
  },
};

/** Redirect back with a one-line message shown by <Flash>. */
export function back(path: string, kind: "ok" | "error", message: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}${kind}=${encodeURIComponent(message)}`);
}

export function isUniqueViolation(e: unknown): boolean {
  return typeof e === "object" && e !== null && "code" in e && (e as { code?: string }).code === "P2002";
}

/** yyyy-mm-dd in Addis Ababa for <input type="date"> */
export function dateInput(d: Date | null | undefined): string {
  if (!d) return "";
  return new Date(d.getTime() + 3 * 3600_000).toISOString().slice(0, 10);
}
