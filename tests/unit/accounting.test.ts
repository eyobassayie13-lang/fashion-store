import { describe, expect, it } from "vitest";
import { AccountingError, bpsToPercent, computeLineAccounting } from "@/server/accounting";

const base = { unitPriceCents: 300_000, quantity: 2, unitCostCents: null, commissionBps: null, agreementType: null } as const;

describe("computeLineAccounting", () => {
  it("own label: full revenue, cost when known", () => {
    expect(computeLineAccounting({ ...base, source: "OWN_LABEL", unitCostCents: 110_000 })).toEqual({
      lineTotalCents: 600_000,
      supplierPayoutCents: 0,
      businessRevenueCents: 600_000,
      costCents: 220_000,
    });
  });
  it("wholesale partner stock behaves like own stock", () => {
    const r = computeLineAccounting({ ...base, source: "PARTNER", agreementType: "WHOLESALE", unitCostCents: 165_000 });
    expect(r).toEqual({ lineTotalCents: 600_000, supplierPayoutCents: 0, businessRevenueCents: 600_000, costCents: 330_000 });
  });
  it("consignment: business keeps the commission, partner gets the rest", () => {
    const r = computeLineAccounting({ ...base, source: "PARTNER", agreementType: "CONSIGNMENT", commissionBps: 3000 });
    expect(r.businessRevenueCents).toBe(180_000);
    expect(r.supplierPayoutCents).toBe(420_000);
    expect(r.businessRevenueCents + r.supplierPayoutCents).toBe(r.lineTotalCents);
  });
  it("commission rounds to the nearest santim and still sums exactly", () => {
    const r = computeLineAccounting({ source: "PARTNER", agreementType: "COMMISSION", commissionBps: 2550, unitPriceCents: 99_999, quantity: 1, unitCostCents: null });
    expect(r.businessRevenueCents).toBe(25_500);
    expect(r.businessRevenueCents + r.supplierPayoutCents).toBe(99_999);
  });
  it("refuses partner lines without a valid agreement", () => {
    expect(() => computeLineAccounting({ ...base, source: "PARTNER" })).toThrow(AccountingError);
    expect(() => computeLineAccounting({ ...base, source: "PARTNER", agreementType: "COMMISSION", commissionBps: null })).toThrow(AccountingError);
    expect(() => computeLineAccounting({ ...base, source: "PARTNER", agreementType: "COMMISSION", commissionBps: 12_000 })).toThrow(AccountingError);
  });
  it("formats basis points", () => {
    expect(bpsToPercent(3000)).toBe("30%");
    expect(bpsToPercent(2550)).toBe("25.50%");
    expect(bpsToPercent(null)).toBe("—");
  });
});
