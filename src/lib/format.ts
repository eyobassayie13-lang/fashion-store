import { locale } from "@/config/brand";

/** Money is stored as integer santim (1 ETB = 100 santim). */
export function formatETB(cents: number): string {
  const birr = cents / 100;
  const hasFraction = cents % 100 !== 0;
  return `ETB ${birr.toLocaleString("en-US", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

/** The same amount the way shoppers say it: "16,500 birr". */
export function formatBirr(cents: number): string {
  return `${formatETB(cents).slice(4)} birr`;
}

/** "size M", but just "one size" for pieces that come in one. */
export function sizeText(size: string): string {
  return /^one size$/i.test(size) ? "one size" : `size ${size}`;
}

/** Parses a birr amount typed by an admin ("1,250.50") into santim. Returns null if invalid. */
export function parseBirrToCents(input: string | null | undefined): number | null {
  if (input == null) return null;
  const cleaned = String(input).replace(/[,\s]/g, "").replace(/^ETB/i, "");
  if (cleaned === "") return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, frac = ""] = cleaned.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

export function centsToBirrInput(cents: number | null | undefined): string {
  if (cents == null) return "";
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: locale.timeZone,
  day: "numeric",
  month: "short",
  year: "numeric",
});
const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: locale.timeZone,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** Dates are displayed in Africa/Addis_Ababa regardless of server timezone. */
export function formatDate(d: Date | string): string {
  return dateFmt.format(new Date(d));
}
export function formatDateTime(d: Date | string): string {
  return dateTimeFmt.format(new Date(d));
}

export function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split(/[_\s]+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
