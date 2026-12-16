import { describe, expect, it } from "vitest";
import { publicationProblems, type PublicationInput } from "@/server/publication";

const now = new Date("2026-12-15T00:00:00Z");
const good: PublicationInput = {
  name: "Relaxed Linen Shirt",
  description: "An easy linen shirt with a soft collar.",
  priceCents: 260_000,
  categoryId: "cat",
  material: "100% linen",
  careInstructions: "Wash cold",
  imageCount: 2,
  activeVariantCount: 4,
  source: "OWN_LABEL",
  supplier: null,
  agreement: null,
  supplierId: null,
  unitCostCents: null,
};
const agreement = { status: "ACTIVE" as const, type: "CONSIGNMENT" as const, commissionBps: 3000, effectiveFrom: new Date("2026-01-01"), effectiveTo: null, supplierId: "s1" };
const partner: PublicationInput = { ...good, source: "PARTNER", supplierId: "s1", supplier: { isActive: true }, agreement };

describe("publicationProblems", () => {
  it("accepts a complete own-label product without measurements", () => {
    expect(publicationProblems(good, now)).toEqual([]);
  });
  it("requires images, variants, material, care, price and a real description", () => {
    const p = publicationProblems({ ...good, imageCount: 0, activeVariantCount: 0, material: null, careInstructions: " ", priceCents: 0, description: "short" }, now);
    expect(p).toHaveLength(6);
  });
  it("accepts a partner product with an active, in-date agreement", () => {
    expect(publicationProblems(partner, now)).toEqual([]);
  });
  it("rejects partner products with missing, foreign, ended or future agreements", () => {
    expect(publicationProblems({ ...partner, agreement: null }, now).length).toBeGreaterThan(0);
    expect(publicationProblems({ ...partner, agreement: { ...agreement, supplierId: "other" } }, now)).toContain("The agreement belongs to a different supplier.");
    expect(publicationProblems({ ...partner, agreement: { ...agreement, effectiveTo: new Date("2026-06-01") } }, now)).toContain("The supply agreement has ended.");
    expect(publicationProblems({ ...partner, agreement: { ...agreement, effectiveFrom: new Date("2027-01-01") } }, now)).toContain("The supply agreement has not started yet.");
    expect(publicationProblems({ ...partner, supplier: { isActive: false } }, now)).toContain("The linked supplier is deactivated.");
  });
  it("requires the purchase cost for wholesale stock", () => {
    const w = { ...partner, agreement: { ...agreement, type: "WHOLESALE" as const, commissionBps: null } };
    expect(publicationProblems(w, now)).toContain("Record the wholesale purchase cost for this product.");
    expect(publicationProblems({ ...w, unitCostCents: 150_000 }, now)).toEqual([]);
  });
});
