/**
 * Pure pricing functions. All amounts are integer santim.
 * These run on the server only; client-supplied prices are never used.
 */

export type DiscountRule = {
  code: string;
  type: "PERCENT" | "FIXED";
  value: number;
  minSubtotalCents: number;
  maxUses: number | null;
  usedCount: number;
  startsAt: Date | null;
  endsAt: Date | null;
  isActive: boolean;
};

export type DeliveryRule = {
  feeCents: number;
  freeThresholdCents: number | null;
  isActive: boolean;
};

export type PricedLine = { unitPriceCents: number; quantity: number };

export type DiscountResult =
  | { ok: true; discountCents: number }
  | { ok: false; reason: string };

export function evaluateDiscount(
  rule: DiscountRule | null,
  subtotalCents: number,
  now: Date = new Date(),
): DiscountResult {
  if (!rule) return { ok: false, reason: "This code is not valid." };
  if (!rule.isActive) return { ok: false, reason: "This code is no longer active." };
  if (rule.startsAt && now < rule.startsAt) return { ok: false, reason: "This code is not active yet." };
  if (rule.endsAt && now > rule.endsAt) return { ok: false, reason: "This code has expired." };
  if (rule.maxUses != null && rule.usedCount >= rule.maxUses)
    return { ok: false, reason: "This code has reached its usage limit." };
  if (subtotalCents < rule.minSubtotalCents)
    return { ok: false, reason: "Your order does not meet this code's minimum spend." };

  let discount = 0;
  if (rule.type === "PERCENT") {
    const pct = Math.min(Math.max(rule.value, 0), 100);
    discount = Math.floor((subtotalCents * pct) / 100);
  } else {
    discount = Math.max(rule.value, 0);
  }
  return { ok: true, discountCents: Math.min(discount, subtotalCents) };
}

export function subtotalOf(lines: PricedLine[]): number {
  return lines.reduce((sum, l) => sum + l.unitPriceCents * l.quantity, 0);
}

/** Free-delivery thresholds are checked against the merchandise total after discounts. */
export function deliveryFeeFor(zone: DeliveryRule | null, merchandiseCents: number): number | null {
  if (!zone || !zone.isActive) return null;
  if (zone.freeThresholdCents != null && merchandiseCents >= zone.freeThresholdCents) return 0;
  return zone.feeCents;
}

export type Totals = {
  subtotalCents: number;
  discountCents: number;
  deliveryFeeCents: number;
  totalCents: number;
};

export function computeTotals(
  lines: PricedLine[],
  discountCents: number,
  deliveryFeeCents: number,
): Totals {
  const subtotalCents = subtotalOf(lines);
  const discount = Math.min(Math.max(discountCents, 0), subtotalCents);
  const delivery = Math.max(deliveryFeeCents, 0);
  return {
    subtotalCents,
    discountCents: discount,
    deliveryFeeCents: delivery,
    totalCents: subtotalCents - discount + delivery,
  };
}
