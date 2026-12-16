/**
 * Per-line accounting for the hybrid inventory model, frozen on each OrderItem at the time of sale.
 *
 * - OWN_LABEL: the business keeps the full line price as revenue; cost of goods recorded when known.
 * - PARTNER + WHOLESALE: the business bought the stock outright, so it behaves like own stock:
 *   full line price is revenue, wholesale purchase cost is the cost of goods.
 * - PARTNER + CONSIGNMENT / COMMISSION: the partner owns the goods. The business keeps the
 *   agreed commission; the remainder is owed to the partner as a payout.
 *
 * Order-level discounts are absorbed by the business and do not reduce partner payouts
 * (payouts are calculated from the catalogue price). Change this here if agreements differ.
 */

export type ProductSourceT = "OWN_LABEL" | "PARTNER";
export type AgreementTypeT = "CONSIGNMENT" | "COMMISSION" | "WHOLESALE";

export type LineAccountingInput = {
  source: ProductSourceT;
  agreementType: AgreementTypeT | null;
  commissionBps: number | null;
  unitCostCents: number | null;
  unitPriceCents: number;
  quantity: number;
};

export type LineAccounting = {
  lineTotalCents: number;
  supplierPayoutCents: number;
  businessRevenueCents: number;
  costCents: number | null;
};

export class AccountingError extends Error {}

export function computeLineAccounting(input: LineAccountingInput): LineAccounting {
  const lineTotalCents = input.unitPriceCents * input.quantity;
  const cost = input.unitCostCents != null ? input.unitCostCents * input.quantity : null;

  if (input.source === "OWN_LABEL") {
    return { lineTotalCents, supplierPayoutCents: 0, businessRevenueCents: lineTotalCents, costCents: cost };
  }

  switch (input.agreementType) {
    case "WHOLESALE":
      return { lineTotalCents, supplierPayoutCents: 0, businessRevenueCents: lineTotalCents, costCents: cost };
    case "CONSIGNMENT":
    case "COMMISSION": {
      if (input.commissionBps == null || input.commissionBps < 0 || input.commissionBps > 10000) {
        throw new AccountingError("Partner product has no valid commission rate.");
      }
      const commission = Math.round((lineTotalCents * input.commissionBps) / 10000);
      return {
        lineTotalCents,
        supplierPayoutCents: lineTotalCents - commission,
        businessRevenueCents: commission,
        costCents: null,
      };
    }
    default:
      throw new AccountingError("Partner product has no supply agreement.");
  }
}

export function bpsToPercent(bps: number | null | undefined): string {
  if (bps == null) return "—";
  return `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 2)}%`;
}
