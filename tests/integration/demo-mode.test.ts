import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { CheckoutError, placeOrder, transitionOrder } from "@/server/orders/service";
import { salesReport, saleOrderWhere } from "@/server/admin/reports";
import { onSale } from "@/server/visibility";
import { paymentOptions } from "@/server/payments";
import { listProducts } from "@/server/catalog";
import { cartWith, checkout, resetDb, seedBasics } from "./helpers";

const setDemo = (on: boolean) => {
  if (on) process.env.DEMO_MODE = "true";
  else delete process.env.DEMO_MODE;
};

beforeEach(async () => {
  setDemo(false);
  await resetDb();
});
afterEach(() => setDemo(false));
afterAll(() => prisma.$disconnect());

/** A real product and a concept (sample) product, both published, partner-sourced so payouts can be checked. */
async function catalogue() {
  const base = await seedBasics({ partner: true });
  const sample = await prisma.product.create({
    data: {
      name: "Concept Coat",
      slug: "concept-coat",
      gender: "WOMEN",
      categoryId: base.category.id,
      status: "PUBLISHED",
      isSample: true,
      priceCents: 300_000,
      source: "PARTNER",
      supplierId: base.product.supplierId,
      agreementId: base.product.agreementId,
    },
  });
  const sampleVariant = await prisma.productVariant.create({ data: { productId: sample.id, sku: "CONCEPT-M", size: "M", color: "Camel", stockQuantity: 5 } });
  return { ...base, sample, sampleVariant };
}

describe("demo mode off (real trading)", () => {
  it("hides concept products everywhere customers look", async () => {
    const c = await catalogue();
    const visible = await prisma.product.findMany({ where: onSale(), select: { slug: true } });
    expect(visible.map((p) => p.slug)).toEqual([c.product.slug]);
    const listing = await listProducts({});
    expect(listing.products.map((p) => p.slug)).not.toContain("concept-coat");
  });

  it("refuses to order a concept product, even if it is already in a bag", async () => {
    const c = await catalogue();
    const cart = await cartWith(c.sampleVariant.id, 1);
    await expect(placeOrder(checkout(c.zone.id), cart.id, null)).rejects.toBeInstanceOf(CheckoutError);
    expect(await prisma.order.count()).toBe(0);
    expect((await prisma.productVariant.findUniqueOrThrow({ where: { id: c.sampleVariant.id } })).reservedQuantity).toBe(0);
  });

  it("places real orders as real (isDemo = false)", async () => {
    const c = await catalogue();
    const res = await placeOrder(checkout(c.zone.id), (await cartWith(c.variant.id, 1)).id, null);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: res.orderId } })).isDemo).toBe(false);
    expect(paymentOptions({ cashOnDeliveryEnabled: true, onlinePaymentEnabled: true }).find((o) => o.method === "CASH_ON_DELIVERY")?.label).toBe("Pay on delivery");
  });
});

describe("demo mode on (presentation)", () => {
  it("shows concept products and marks every order as a sandbox order", async () => {
    const c = await catalogue();
    setDemo(true);
    const visible = await prisma.product.findMany({ where: onSale(), select: { slug: true } });
    expect(visible.map((p) => p.slug).sort()).toEqual(["concept-coat", c.product.slug].sort());

    const res = await placeOrder(checkout(c.zone.id), (await cartWith(c.sampleVariant.id, 1)).id, null);
    const order = await prisma.order.findUniqueOrThrow({ where: { id: res.orderId } });
    expect(order.isDemo).toBe(true);
    // Business logic still runs normally: stock is reserved and accounting is snapshotted.
    expect((await prisma.productVariant.findUniqueOrThrow({ where: { id: c.sampleVariant.id } })).reservedQuantity).toBe(1);
    expect(await prisma.orderItem.findFirstOrThrow({ where: { orderId: order.id } })).toMatchObject({ businessRevenueCents: 90_000, supplierPayoutCents: 210_000 });
  });

  it("labels pay-on-delivery as a sandbox order and offers no real payment providers", async () => {
    setDemo(true);
    const options = paymentOptions({ cashOnDeliveryEnabled: true, onlinePaymentEnabled: true });
    expect(options.find((o) => o.method === "CASH_ON_DELIVERY")?.label).toBe("Sandbox order");
    expect(options.map((o) => o.method)).not.toContain("CHAPA");
    expect(options.map((o) => o.method)).not.toContain("ARIFPAY");
  });
});

describe("demo activity never contaminates real reporting", () => {
  it("keeps sandbox and real orders apart in sales, revenue and supplier payouts, in both modes", async () => {
    const c = await catalogue();

    // One real order (demo off): partner product at 2,000 birr → revenue 600, payout 1,400.
    const real = await placeOrder(checkout(c.zone.id), (await cartWith(c.variant.id, 1)).id, null);
    await transitionOrder(real.orderId, "CONFIRMED", { actor: "admin" });

    // One sandbox order (demo on): concept coat at 3,000 birr → revenue 900, payout 2,100.
    setDemo(true);
    const sandbox = await placeOrder(checkout(c.zone.id), (await cartWith(c.sampleVariant.id, 1)).id, null);
    await transitionOrder(sandbox.orderId, "CONFIRMED", { actor: "admin" });

    let r = await salesReport("all");
    expect(r).toMatchObject({ orderCount: 1, grossSales: 300_000, commissions: 90_000, partnerPayouts: 210_000 });

    // Switch back to real trading: only the real order counts; the sandbox order stays excluded.
    setDemo(false);
    r = await salesReport("all");
    expect(r).toMatchObject({ orderCount: 1, grossSales: 200_000, commissions: 60_000, partnerPayouts: 140_000 });

    const payoutsDue = await prisma.orderItem.aggregate({ where: { supplierId: c.product.supplierId, order: saleOrderWhere() }, _sum: { supplierPayoutCents: true } });
    expect(payoutsDue._sum.supplierPayoutCents).toBe(140_000);
  });
});
