import { describe, expect, it } from "vitest";
import { computeTotals, deliveryFeeFor, evaluateDiscount, subtotalOf, type DiscountRule } from "@/server/pricing";

const rule = (over: Partial<DiscountRule> = {}): DiscountRule => ({
  code: "TEST",
  type: "PERCENT",
  value: 10,
  minSubtotalCents: 0,
  maxUses: null,
  usedCount: 0,
  startsAt: null,
  endsAt: null,
  isActive: true,
  ...over,
});

describe("evaluateDiscount", () => {
  const now = new Date("2026-12-15T12:00:00Z");
  it("applies a percentage, rounding down to the santim", () => {
    expect(evaluateDiscount(rule({ value: 15 }), 99_999, now)).toEqual({ ok: true, discountCents: 14_999 });
  });
  it("applies a fixed amount but never more than the subtotal", () => {
    expect(evaluateDiscount(rule({ type: "FIXED", value: 50_000 }), 30_000, now)).toEqual({ ok: true, discountCents: 30_000 });
  });
  it("rejects unknown, inactive, early, expired and exhausted codes", () => {
    expect(evaluateDiscount(null, 1000, now).ok).toBe(false);
    expect(evaluateDiscount(rule({ isActive: false }), 1000, now).ok).toBe(false);
    expect(evaluateDiscount(rule({ startsAt: new Date("2026-12-16T00:00:00Z") }), 1000, now).ok).toBe(false);
    expect(evaluateDiscount(rule({ endsAt: new Date("2026-12-14T00:00:00Z") }), 1000, now).ok).toBe(false);
    expect(evaluateDiscount(rule({ maxUses: 5, usedCount: 5 }), 1000, now).ok).toBe(false);
  });
  it("enforces the minimum spend", () => {
    const r = evaluateDiscount(rule({ minSubtotalCents: 200_000 }), 199_999, now);
    expect(r.ok).toBe(false);
    expect(evaluateDiscount(rule({ minSubtotalCents: 200_000 }), 200_000, now).ok).toBe(true);
  });
  it("caps silly percentages at 100%", () => {
    expect(evaluateDiscount(rule({ value: 250 }), 1000, now)).toEqual({ ok: true, discountCents: 1000 });
  });
});

describe("delivery and totals", () => {
  const zone = { feeCents: 15_000, freeThresholdCents: 500_000, isActive: true };
  it("charges the zone fee below the threshold and nothing at or above it", () => {
    expect(deliveryFeeFor(zone, 499_999)).toBe(15_000);
    expect(deliveryFeeFor(zone, 500_000)).toBe(0);
  });
  it("returns null for missing or inactive zones", () => {
    expect(deliveryFeeFor(null, 1)).toBeNull();
    expect(deliveryFeeFor({ ...zone, isActive: false }, 1)).toBeNull();
  });
  it("computes totals from server prices", () => {
    const lines = [
      { unitPriceCents: 260_000, quantity: 2 },
      { unitPriceCents: 125_000, quantity: 1 },
    ];
    expect(subtotalOf(lines)).toBe(645_000);
    expect(computeTotals(lines, 64_500, 15_000)).toEqual({ subtotalCents: 645_000, discountCents: 64_500, deliveryFeeCents: 15_000, totalCents: 595_500 });
  });
  it("clamps negative or oversized discounts", () => {
    expect(computeTotals([{ unitPriceCents: 1000, quantity: 1 }], 5000, 0).totalCents).toBe(0);
    expect(computeTotals([{ unitPriceCents: 1000, quantity: 1 }], -500, 0).totalCents).toBe(1000);
  });
});
