/**
 * A product only becomes visible on the storefront when it passes these checks.
 * Measurements are intentionally NOT required: when they are missing the product
 * page says so instead of showing invented numbers.
 */
export type PublicationInput = {
  name: string;
  description: string;
  priceCents: number;
  categoryId: string | null;
  material: string | null;
  careInstructions: string | null;
  imageCount: number;
  activeVariantCount: number;
  source: "OWN_LABEL" | "PARTNER";
  supplier: { isActive: boolean } | null;
  agreement: {
    status: "DRAFT" | "ACTIVE" | "ENDED";
    type: "CONSIGNMENT" | "COMMISSION" | "WHOLESALE";
    commissionBps: number | null;
    effectiveFrom: Date;
    effectiveTo: Date | null;
    supplierId: string;
  } | null;
  supplierId: string | null;
  unitCostCents: number | null;
};

export function publicationProblems(p: PublicationInput, now: Date = new Date()): string[] {
  const problems: string[] = [];
  if (p.name.trim().length < 2) problems.push("Add a product name.");
  if (p.description.trim().length < 20) problems.push("Write a description of at least 20 characters.");
  if (!(p.priceCents > 0)) problems.push("Set a price above zero.");
  if (!p.categoryId) problems.push("Choose a category.");
  if (!p.material?.trim()) problems.push("Add the material composition.");
  if (!p.careInstructions?.trim()) problems.push("Add care instructions.");
  if (p.imageCount < 1) problems.push("Upload at least one product image.");
  if (p.activeVariantCount < 1) problems.push("Add at least one active size/colour variant.");

  if (p.source === "PARTNER") {
    if (!p.supplierId || !p.supplier) problems.push("Partner products must be linked to a supplier.");
    else if (!p.supplier.isActive) problems.push("The linked supplier is deactivated.");
    if (!p.agreement) problems.push("Partner products must be linked to a supply agreement.");
    else {
      if (p.agreement.supplierId !== p.supplierId) problems.push("The agreement belongs to a different supplier.");
      if (p.agreement.status !== "ACTIVE") problems.push("The supply agreement is not active.");
      if (p.agreement.effectiveFrom > now) problems.push("The supply agreement has not started yet.");
      if (p.agreement.effectiveTo && p.agreement.effectiveTo < now) problems.push("The supply agreement has ended.");
      if (p.agreement.type !== "WHOLESALE" && p.agreement.commissionBps == null)
        problems.push("The supply agreement has no commission rate.");
      if (p.agreement.type === "WHOLESALE" && p.unitCostCents == null)
        problems.push("Record the wholesale purchase cost for this product.");
    }
  }
  return problems;
}
