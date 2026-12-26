import "server-only";
import { prisma } from "@/lib/db";
import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import { isDemoMode } from "@/config/demo";

/**
 * Orders that count as sales: confirmed or paid and not cancelled/returned/refunded.
 * Pending-payment orders are not sales yet.
 */
export const SALE_STATUSES: OrderStatus[] = ["PAID", "CONFIRMED", "PROCESSING", "READY_FOR_DISPATCH", "SHIPPED", "DELIVERED", "RETURN_REQUESTED"];

/**
 * Orders that count as sales in the current mode. Sandbox (demo) orders and real orders are
 * never mixed: with demo mode off only real orders count; with it on only sandbox orders do.
 */
export function saleOrderWhere(extra: Prisma.OrderWhereInput = {}): Prisma.OrderWhereInput {
  return { status: { in: SALE_STATUSES }, isDemo: isDemoMode(), ...extra };
}

export type Range = "7" | "30" | "90" | "all";

export function rangeStart(range: Range): Date | null {
  if (range === "all") return null;
  return new Date(Date.now() - Number(range) * 86400_000);
}

export async function salesReport(range: Range) {
  const since = rangeStart(range);
  const orderWhere = saleOrderWhere(since ? { createdAt: { gte: since } } : {});

  const [orders, bySource, byAgreement, bySupplier, refunds, deliveryCosts, linesWithoutCost] = await Promise.all([
    prisma.order.aggregate({ where: orderWhere, _sum: { subtotalCents: true, discountCents: true, deliveryFeeCents: true, totalCents: true }, _count: true }),
    prisma.orderItem.groupBy({
      by: ["source"],
      where: { order: orderWhere },
      _sum: { lineTotalCents: true, businessRevenueCents: true, supplierPayoutCents: true, costCents: true, quantity: true },
    }),
    prisma.orderItem.groupBy({
      by: ["agreementType"],
      where: { order: orderWhere, source: "PARTNER" },
      _sum: { lineTotalCents: true, businessRevenueCents: true, supplierPayoutCents: true },
    }),
    prisma.orderItem.groupBy({
      by: ["supplierId", "supplierName"],
      where: { order: orderWhere, source: "PARTNER" },
      _sum: { lineTotalCents: true, supplierPayoutCents: true, businessRevenueCents: true, quantity: true },
      orderBy: { _sum: { lineTotalCents: "desc" } },
      take: 10,
    }),
    // Partial refunds on orders that still count as sales (fully refunded orders are excluded above).
    prisma.refund.aggregate({ where: { order: orderWhere }, _sum: { amountCents: true } }),
    prisma.shipment.aggregate({ where: { order: orderWhere }, _sum: { deliveryCostCents: true } }),
    prisma.orderItem.count({
      where: { order: orderWhere, costCents: null, OR: [{ source: "OWN_LABEL" }, { agreementType: "WHOLESALE" }] },
    }),
  ]);

  const own = bySource.find((r) => r.source === "OWN_LABEL")?._sum;
  const partner = bySource.find((r) => r.source === "PARTNER")?._sum;
  const commissions = byAgreement
    .filter((r) => r.agreementType === "CONSIGNMENT" || r.agreementType === "COMMISSION")
    .reduce((n, r) => n + (r._sum.businessRevenueCents ?? 0), 0);
  const wholesale = byAgreement.find((r) => r.agreementType === "WHOLESALE")?._sum;
  const lineRevenue = bySource.reduce((n, r) => n + (r._sum.businessRevenueCents ?? 0), 0);
  const discounts = orders._sum.discountCents ?? 0;
  const knownCost = bySource.reduce((n, r) => n + (r._sum.costCents ?? 0), 0);
  const refunded = refunds._sum.amountCents ?? 0;
  const deliveryFees = orders._sum.deliveryFeeCents ?? 0;
  const deliveryCost = deliveryCosts._sum.deliveryCostCents ?? 0;
  const businessRevenue = lineRevenue - discounts;

  return {
    orderCount: orders._count,
    grossSales: orders._sum.subtotalCents ?? 0, // merchandise value before discounts
    discounts,
    deliveryFees,
    deliveryCost,
    refunded,
    collected: orders._sum.totalCents ?? 0,
    ownLabelSales: own?.lineTotalCents ?? 0,
    partnerSales: partner?.lineTotalCents ?? 0,
    commissions,
    wholesaleSales: wholesale?.lineTotalCents ?? 0,
    partnerPayouts: partner?.supplierPayoutCents ?? 0,
    // What the business keeps from merchandise: own-label + wholesale sales + partner commissions − discounts (absorbed by the business).
    businessRevenue,
    knownCost,
    /**
     * Contribution margin = business revenue − recorded cost of goods + delivery fees charged
     * − recorded delivery costs − partial refunds. Lines without a recorded cost are counted
     * as zero cost, so the margin is overstated while linesWithoutCost > 0.
     */
    contributionMargin: businessRevenue - knownCost + deliveryFees - deliveryCost - refunded,
    linesWithoutCost,
    bySupplier: bySupplier.map((r) => ({
      supplierId: r.supplierId,
      name: r.supplierName ?? "Unknown supplier",
      sales: r._sum.lineTotalCents ?? 0,
      payout: r._sum.supplierPayoutCents ?? 0,
      revenue: r._sum.businessRevenueCents ?? 0,
      units: r._sum.quantity ?? 0,
    })),
  };
}

export type LowStockRow = { id: string; sku: string; size: string; color: string; stockQuantity: number; reservedQuantity: number; lowStockThreshold: number; productId: string; productName: string };

/** Active variants of non-archived products whose available units are at or below their threshold. */
export async function lowStock(limit = 50): Promise<LowStockRow[]> {
  return prisma.$queryRaw<LowStockRow[]>`
    SELECT v.id, v.sku, v.size, v.color, v."stockQuantity", v."reservedQuantity", v."lowStockThreshold",
           p.id AS "productId", p.name AS "productName"
    FROM "ProductVariant" v
    JOIN "Product" p ON p.id = v."productId"
    WHERE v."isActive" = true AND p.status <> 'ARCHIVED'
      AND (v."stockQuantity" - v."reservedQuantity") <= v."lowStockThreshold"
    ORDER BY (v."stockQuantity" - v."reservedQuantity") ASC, p.name ASC
    LIMIT ${limit}`;
}
