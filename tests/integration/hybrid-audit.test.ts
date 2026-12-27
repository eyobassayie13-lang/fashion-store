import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { CheckoutError, placeOrder, transitionOrder } from "@/server/orders/service";
import { salesReport } from "@/server/admin/reports";
import { findCustomerOrder } from "@/server/customer-orders";
import { onSale } from "@/server/visibility";
import { randomToken } from "@/lib/tokens";
import { checkout, resetDb } from "./helpers";

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

/**
 * One mixed basket, priced in birr:
 *   Own-label shirt   2 × 1,000 (unit cost 400)
 *   Consignment dress 1 × 2,000 (30% commission, supplier A)
 *   Wholesale blazer  1 × 1,500 (bought at 900, supplier B)
 * Subtotal 5,500 · 10% code −550 · delivery 150 (free only from 5,000 after discount; 4,950 < 5,000)
 */
async function mixedCatalogue() {
  const category = await prisma.category.create({ data: { name: "All", slug: "all" } });
  const zone = await prisma.deliveryZone.create({ data: { city: "Addis Ababa", name: "Bole", feeCents: 15_000, freeThresholdCents: 500_000, estimate: "1 day" } });
  await prisma.storeSettings.create({ data: { id: "store" } });
  const supA = await prisma.supplier.create({ data: { name: "Partner A", type: "LOCAL" } });
  const supB = await prisma.supplier.create({ data: { name: "Partner B", type: "INTERNATIONAL" } });
  const consignment = await prisma.supplierAgreement.create({ data: { supplierId: supA.id, name: "A terms", type: "CONSIGNMENT", commissionBps: 3000, effectiveFrom: new Date("2026-01-01") } });
  const wholesale = await prisma.supplierAgreement.create({ data: { supplierId: supB.id, name: "B terms", type: "WHOLESALE", effectiveFrom: new Date("2026-01-01") } });

  const make = async (name: string, priceCents: number, extra: object) => {
    const product = await prisma.product.create({
      data: { name, slug: `${name.toLowerCase().replace(/\s+/g, "-")}-${randomToken(3)}`, gender: "WOMEN", categoryId: category.id, status: "PUBLISHED", priceCents, source: "OWN_LABEL", ...extra },
    });
    const variant = await prisma.productVariant.create({ data: { productId: product.id, sku: `S-${randomToken(4)}`, size: "M", color: "Black", stockQuantity: 10 } });
    return { product, variant };
  };
  const shirt = await make("Own Shirt", 100_000, { unitCostCents: 40_000 });
  const dress = await make("Partner Dress", 200_000, { source: "PARTNER", supplierId: supA.id, agreementId: consignment.id });
  const blazer = await make("Wholesale Blazer", 150_000, { source: "PARTNER", supplierId: supB.id, agreementId: wholesale.id, unitCostCents: 90_000 });
  await prisma.discountCode.create({ data: { code: "TEN", type: "PERCENT", value: 10 } });
  return { zone, shirt, dress, blazer, consignment, supA };
}

async function mixedOrder(c: Awaited<ReturnType<typeof mixedCatalogue>>) {
  const cart = await prisma.cart.create({
    data: {
      tokenHash: randomToken(16),
      discountCode: "TEN",
      items: { create: [{ variantId: c.shirt.variant.id, quantity: 2 }, { variantId: c.dress.variant.id, quantity: 1 }, { variantId: c.blazer.variant.id, quantity: 1 }] },
    },
  });
  return placeOrder(checkout(c.zone.id), cart.id, null);
}

describe("hybrid accounting with real numbers", () => {
  it("snapshots each line and totals the order correctly", async () => {
    const c = await mixedCatalogue();
    const res = await mixedOrder(c);
    const order = await prisma.order.findUniqueOrThrow({ where: { id: res.orderId }, include: { items: true } });
    expect(order).toMatchObject({ subtotalCents: 550_000, discountCents: 55_000, deliveryFeeCents: 15_000, totalCents: 510_000 });

    const byName = Object.fromEntries(order.items.map((i) => [i.productName, i]));
    expect(byName["Own Shirt"]).toMatchObject({ source: "OWN_LABEL", lineTotalCents: 200_000, businessRevenueCents: 200_000, supplierPayoutCents: 0, costCents: 80_000 });
    expect(byName["Partner Dress"]).toMatchObject({ source: "PARTNER", agreementType: "CONSIGNMENT", commissionBps: 3000, lineTotalCents: 200_000, businessRevenueCents: 60_000, supplierPayoutCents: 140_000, supplierName: "Partner A" });
    expect(byName["Wholesale Blazer"]).toMatchObject({ source: "PARTNER", agreementType: "WHOLESALE", lineTotalCents: 150_000, businessRevenueCents: 150_000, supplierPayoutCents: 0, costCents: 90_000 });
  });

  it("dashboard figures match a hand calculation, including refunds and delivery cost", async () => {
    const c = await mixedCatalogue();
    const res = await mixedOrder(c);
    // Pending (unconfirmed) orders are not sales yet.
    expect((await salesReport("all")).orderCount).toBe(0);

    await transitionOrder(res.orderId, "CONFIRMED", { actor: "admin" });
    await prisma.shipment.update({ where: { orderId: res.orderId }, data: { deliveryCostCents: 10_000 } });
    let r = await salesReport("all");
    expect(r).toMatchObject({
      orderCount: 1,
      grossSales: 550_000,
      discounts: 55_000,
      deliveryFees: 15_000,
      deliveryCost: 10_000,
      collected: 510_000,
      ownLabelSales: 200_000,
      partnerSales: 350_000,
      wholesaleSales: 150_000,
      commissions: 60_000,
      partnerPayouts: 140_000,
      businessRevenue: 355_000, // 200,000 + 60,000 + 150,000 − 55,000 discount
      knownCost: 170_000, // 80,000 + 90,000
      linesWithoutCost: 0,
      contributionMargin: 190_000, // 355,000 − 170,000 + 15,000 − 10,000
    });

    await prisma.refund.create({ data: { orderId: res.orderId, amountCents: 20_000, method: "telebirr" } });
    r = await salesReport("all");
    expect(r.refunded).toBe(20_000);
    expect(r.contributionMargin).toBe(170_000);

    // Cancelled orders drop out of sales entirely.
    await transitionOrder(res.orderId, "CANCELLED", { actor: "admin" });
    expect((await salesReport("all")).grossSales).toBe(0);
  });

  it("keeps historical terms when an agreement changes later", async () => {
    const c = await mixedCatalogue();
    const res = await mixedOrder(c);
    await prisma.supplierAgreement.update({ where: { id: c.consignment.id }, data: { commissionBps: 4500 } });
    await prisma.product.update({ where: { id: c.dress.product.id }, data: { priceCents: 999_900, name: "Renamed" } });
    const item = await prisma.orderItem.findFirstOrThrow({ where: { orderId: res.orderId, productId: c.dress.product.id } });
    expect(item).toMatchObject({ productName: "Partner Dress", unitPriceCents: 200_000, commissionBps: 3000, businessRevenueCents: 60_000, supplierPayoutCents: 140_000 });
  });

  it("never exposes supplier or cost data in the customer order view", async () => {
    const c = await mixedCatalogue();
    const res = await mixedOrder(c);
    const view = await findCustomerOrder(res.orderNumber, { token: res.accessToken });
    const json = JSON.stringify(view);
    for (const leak of ["Partner A", "supplier", "commission", "Payout", "costCents", "CONSIGNMENT", "WHOLESALE", "OWN_LABEL", "businessRevenue"]) {
      expect(json).not.toContain(leak);
    }
    // Wrong token or another user's id gets nothing.
    expect(await findCustomerOrder(res.orderNumber, { token: "x".repeat(32) })).toBeNull();
    expect(await findCustomerOrder(res.orderNumber, { userId: "someone-else" })).toBeNull();
  });
});

describe("audit fixes", () => {
  it("hides and refuses partner products whose agreement has expired", async () => {
    const c = await mixedCatalogue();
    await prisma.supplierAgreement.update({ where: { id: c.consignment.id }, data: { effectiveTo: new Date("2026-02-01") } });
    const visible = await prisma.product.findMany({ where: onSale(), select: { name: true } });
    expect(visible.map((v) => v.name).sort()).toEqual(["Own Shirt", "Wholesale Blazer"]);

    const cart = await prisma.cart.create({ data: { tokenHash: randomToken(16), items: { create: { variantId: c.dress.variant.id, quantity: 1 } } } });
    await expect(placeOrder(checkout(c.zone.id), cart.id, null)).rejects.toBeInstanceOf(CheckoutError);
  });

  it("hides partner products of a deactivated supplier", async () => {
    const c = await mixedCatalogue();
    await prisma.supplier.update({ where: { id: c.supA.id }, data: { isActive: false } });
    const visible = await prisma.product.findMany({ where: onSale(), select: { name: true } });
    expect(visible.map((v) => v.name)).not.toContain("Partner Dress");
  });

  it("rejects checkout when prices changed after the customer saw them", async () => {
    const c = await mixedCatalogue();
    const cart = await prisma.cart.create({ data: { tokenHash: randomToken(16), items: { create: { variantId: c.shirt.variant.id, quantity: 1 } } } });
    await prisma.product.update({ where: { id: c.shirt.product.id }, data: { priceCents: 120_000 } });
    await expect(placeOrder(checkout(c.zone.id, { expectedSubtotalCents: 100_000 }), cart.id, null)).rejects.toThrow(/Prices in your bag changed/);
    // Nothing was reserved by the rejected attempt.
    expect((await prisma.productVariant.findUniqueOrThrow({ where: { id: c.shirt.variant.id } })).reservedQuantity).toBe(0);
    const ok = await placeOrder(checkout(c.zone.id, { expectedSubtotalCents: 120_000 }), cart.id, null);
    expect(ok.orderNumber).toBeTruthy();
  });

  it("caps unconfirmed orders per phone number", async () => {
    const c = await mixedCatalogue();
    const phone = "+251922222222";
    for (let i = 0; i < 3; i++) {
      const cart = await prisma.cart.create({ data: { tokenHash: randomToken(16), items: { create: { variantId: c.shirt.variant.id, quantity: 1 } } } });
      await placeOrder(checkout(c.zone.id, { phone }), cart.id, null);
    }
    const cart = await prisma.cart.create({ data: { tokenHash: randomToken(16), items: { create: { variantId: c.shirt.variant.id, quantity: 1 } } } });
    await expect(placeOrder(checkout(c.zone.id, { phone }), cart.id, null)).rejects.toThrow(/waiting for confirmation/);
  });

  it("does not restock twice when an item was already restocked from its return request", async () => {
    const c = await mixedCatalogue();
    const cart = await prisma.cart.create({ data: { tokenHash: randomToken(16), items: { create: [{ variantId: c.shirt.variant.id, quantity: 2 }] } } });
    const res = await placeOrder(checkout(c.zone.id), cart.id, null);
    for (const s of ["CONFIRMED", "PROCESSING", "READY_FOR_DISPATCH", "SHIPPED"] as const) await transitionOrder(res.orderId, s, { actor: "admin" });
    await transitionOrder(res.orderId, "DELIVERED", { actor: "admin", cashCollected: true });
    expect((await prisma.productVariant.findUniqueOrThrow({ where: { id: c.shirt.variant.id } })).stockQuantity).toBe(8);

    // One unit comes back via a return request and is restocked (as the admin action does)…
    const { addStock } = await import("@/server/inventory");
    await prisma.$transaction((tx) => addStock(tx, c.shirt.variant.id, 1, "RETURNED", { orderId: res.orderId }));
    // …then the whole order is marked returned with "restock" ticked.
    await transitionOrder(res.orderId, "RETURN_REQUESTED", { actor: "admin" });
    await transitionOrder(res.orderId, "RETURNED", { actor: "admin", restock: true });
    const v = await prisma.productVariant.findUniqueOrThrow({ where: { id: c.shirt.variant.id } });
    expect(v.stockQuantity).toBe(10); // 8 + 1 + 1, not 8 + 1 + 2
    expect(v.reservedQuantity).toBe(0);
  });
});
