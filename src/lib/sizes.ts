const LETTER_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL", "4XL", "ONE SIZE"];

/** Sorts sizes the way shoppers expect: letter sizes in order, then numeric sizes ascending. */
export function compareSizes(a: string, b: string): number {
  const ia = LETTER_ORDER.indexOf(a.toUpperCase());
  const ib = LETTER_ORDER.indexOf(b.toUpperCase());
  if (ia !== -1 && ib !== -1) return ia - ib;
  if (ia !== -1) return -1;
  if (ib !== -1) return 1;
  const na = parseFloat(a);
  const nb = parseFloat(b);
  if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
  return a.localeCompare(b);
}

export const MEASUREMENT_FIELDS = [
  { key: "chest", column: "chestCm", label: "Chest" },
  { key: "waist", column: "waistCm", label: "Waist" },
  { key: "hip", column: "hipCm", label: "Hip" },
  { key: "shoulder", column: "shoulderCm", label: "Shoulder" },
  { key: "length", column: "lengthCm", label: "Length" },
  { key: "sleeve", column: "sleeveCm", label: "Sleeve length" },
  { key: "inseam", column: "inseamCm", label: "Inseam" },
] as const;

export type MeasurementKey = (typeof MEASUREMENT_FIELDS)[number]["key"];
export type MeasurementColumn = (typeof MEASUREMENT_FIELDS)[number]["column"];
