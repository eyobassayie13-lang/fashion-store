import type { Prisma } from "@/generated/prisma/client";
import { isDemoMode } from "@/config/demo";

/**
 * What customers may see and buy. Published own-label products, and published partner
 * products only while their supplier is active and their agreement is active and in date.
 * Publication is checked when a product is published; this rule keeps it true afterwards
 * (e.g. when an agreement's end date passes without anyone editing the product).
 */
export function onSale(now: Date = new Date(), demo: boolean = isDemoMode()): Prisma.ProductWhereInput {
  return {
    status: "PUBLISHED",
    // Concept/sample products exist only for demonstrations.
    ...(demo ? {} : { isSample: false }),
    OR: [
      { source: "OWN_LABEL" },
      {
        source: "PARTNER",
        supplier: { isActive: true },
        agreement: { status: "ACTIVE", effectiveFrom: { lte: now }, OR: [{ effectiveTo: null }, { effectiveTo: { gte: now } }] },
      },
    ],
  };
}

export type SellableInput = {
  status: string;
  isSample: boolean;
  source: string;
  supplier: { isActive: boolean } | null;
  agreement: { status: string; effectiveFrom: Date; effectiveTo: Date | null } | null;
};

/** The same rule as onSale(), for a product already loaded in memory. */
export function isSellable(p: SellableInput, now: Date = new Date(), demo: boolean = isDemoMode()): boolean {
  if (p.status !== "PUBLISHED") return false;
  if (p.isSample && !demo) return false;
  if (p.source === "OWN_LABEL") return true;
  const a = p.agreement;
  return !!p.supplier?.isActive && !!a && a.status === "ACTIVE" && a.effectiveFrom <= now && (a.effectiveTo == null || a.effectiveTo >= now);
}

export const SELLABLE_SELECT = {
  status: true,
  isSample: true,
  source: true,
  supplier: { select: { isActive: true } },
  agreement: { select: { status: true, effectiveFrom: true, effectiveTo: true } },
} as const;
