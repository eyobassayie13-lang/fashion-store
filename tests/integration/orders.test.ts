import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { CheckoutError, confirmPayment, placeOrder, transitionOrder, TransitionError } from "@/server/orders/service";
import { cartWith, checkout, resetDb, seedBasics } from "./helpers";

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

const variantState = (id: string) => prisma.productVariant.findUniqueOrThrow({ where: { id }, select: { stockQuantity: true, reservedQuantity: true } });

describe("placing orders", () => {
  it("never oversells when many customers check out the last units at once", async () => {
    const { variant, zone } = await seedBasics({ stock: 3 });
    const carts = await Promise.all(Array.from({ length: 8 }, () => cartWith(variant.id, 1)));
    const results = await Promise.allSettled(carts.map((c) => placeOrder(checkout(zone.id), c.id, null)));

    const ok = results.filter((r) => r.status === "fulfilled");
    const failed = results.filter((r) => r.status === "rejected");
    expect(ok).toHaveLength(3);
    expect(failed).toHaveLength(5);
    for (const f of failed) expect((f as PromiseRejectedResult).reason).toBeInstanceOf(CheckoutError);
    expect(await variantState(variant.id)).toEqual({ stockQuantity: 3, reservedQuantity: 3 });
  });

  it("creates one order for a repeated submission (idempotency key)", async () => {
    const { variant, zone } = await seedBasics({ stock: 5 });
    const cart = await cartWith(variant.id, 2);
    const input = checkout(zone.id);
    const [a, b] = await Promise.all([placeOrder(input, cart.id, null), placeOrder(input, cart.id, null).catch(() => null)]);
    const again = await placeOrder(input, cart.id, null);
    expect(again.orderNumber).toBe(a.orderNumber);
    if (b) expect(b.orderNumber).toBe(a.orderNumber);
    expect(await prisma.order.count()).toBe(1);
    expect((await variantState(variant.id)).reservedQuantity).toBe(2);
  });

  it("prices from the database, applies delivery and clears the cart", async () => {
    const { variant, zone } = await seedBasics({ price: 120_000 });
    const cart = await cartWith(variant.id, 2);
    const res = await placeOrder(checkout(zone.id), cart.id, null);
    const order = await prisma.order.findUniqueOrThrow({ where: { id: res.orderId } });
    expect(order).toMatchObject({ subtotalCents: 240_000, deliveryFeeCents: 15_000, totalCents: 255_000, status: "PENDING_PAYMENT" });
    expect(await prisma.cartItem.count({ where: { cartId: cart.id } })).toBe(0);
  });

  it("lets only one order claim the last use of a discount code", async () => {
    const { variant, zone } = await seedBasics({ stock: 10 });
    await prisma.discountCode.create({ data: { code: "ONCE", type: "PERCENT", value: 10, maxUses: 1 } });
    const carts = await Promise.all([cartWith(variant.id, 1, "ONCE"), cartWith(variant.id, 1, "ONCE")]);
    const results = await Promise.allSettled(carts.map((c) => placeOrder(checkout(zone.id), c.id, null)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await prisma.discountCode.findUniqueOrThrow({ where: { code: "ONCE" } })).usedCount).toBe(1);
    // The failed checkout rolled back: its stock was not reserved.
    expect((await variantState(variant.id)).reservedQuantity).toBe(1);
  });

  it("freezes partner accounting on the order line", async () => {
    const { variant, zone } = await seedBasics({ partner: true, price: 100_000 });
    const cart = await cartWith(variant.id, 1);
    const res = await placeOrder(checkout(zone.id), cart.id, null);
    const item = await prisma.orderItem.findFirstOrThrow({ where: { orderId: res.orderId } });
    expect(item).toMatchObject({ source: "PARTNER", agreementType: "CONSIGNMENT", commissionBps: 3000, businessRevenueCents: 30_000, supplierPayoutCents: 70_000, supplierName: "Test Partner" });
  });
});

describe("order lifecycle and stock", () => {
  it("releases reserved stock on cancellation", async () => {
    const { variant, zone } = await seedBasics({ stock: 4 });
    const res = await placeOrder(checkout(zone.id), (await cartWith(variant.id, 2)).id, null);
    await transitionOrder(res.orderId, "CANCELLED", { actor: "admin" });
    expect(await variantState(variant.id)).toEqual({ stockQuantity: 4, reservedQuantity: 0 });
  });

  it("commits stock when dispatched and requires cash collection for COD delivery", async () => {
    const { variant, zone, product } = await seedBasics({ stock: 4 });
    const res = await placeOrder(checkout(zone.id), (await cartWith(variant.id, 1)).id, null);
    for (const s of ["CONFIRMED", "PROCESSING", "READY_FOR_DISPATCH", "SHIPPED"] as const) await transitionOrder(res.orderId, s, { actor: "admin" });
    expect(await variantState(variant.id)).toEqual({ stockQuantity: 3, reservedQuantity: 0 });
    await expect(transitionOrder(res.orderId, "DELIVERED", { actor: "admin" })).rejects.toBeInstanceOf(TransitionError);
    await transitionOrder(res.orderId, "DELIVERED", { actor: "admin", cashCollected: true });
    const order = await prisma.order.findUniqueOrThrow({ where: { id: res.orderId } });
    expect(order.paymentStatus).toBe("PAID");
    expect((await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).salesCount).toBe(1);
  });

  it("rejects transitions the state machine does not allow", async () => {
    const { variant, zone } = await seedBasics();
    const res = await placeOrder(checkout(zone.id), (await cartWith(variant.id, 1)).id, null);
    await expect(transitionOrder(res.orderId, "SHIPPED", { actor: "admin" })).rejects.toBeInstanceOf(TransitionError);
  });
});

describe("online payments (mock provider)", () => {
  async function onlineOrder() {
    const { variant, zone } = await seedBasics({ stock: 5 });
    const res = await placeOrder(checkout(zone.id, { paymentMethod: "MOCK" }), (await cartWith(variant.id, 1)).id, null);
    const payment = await prisma.payment.findFirstOrThrow({ where: { orderId: res.orderId } });
    return { res, payment };
  }

  it("does not mark an order paid until the provider confirms, and applies it once", async () => {
    const { res, payment } = await onlineOrder();
    expect(res.checkoutUrl).toContain(`/payments/mock/${encodeURIComponent(payment.reference)}`);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: res.orderId } })).status).toBe("PAYMENT_PENDING");

    // Arriving at the return URL before paying changes nothing.
    expect((await confirmPayment(payment.reference)).outcome).toBe("pending");
    expect((await prisma.order.findUniqueOrThrow({ where: { id: res.orderId } })).paymentStatus).toBe("PENDING");

    await prisma.mockPaymentSession.update({ where: { reference: payment.reference }, data: { status: "success" } });
    const outcomes = await Promise.all([confirmPayment(payment.reference), confirmPayment(payment.reference), confirmPayment(payment.reference)]);
    expect(outcomes.filter((o) => o.outcome === "paid")).toHaveLength(1);
    const order = await prisma.order.findUniqueOrThrow({ where: { id: res.orderId }, include: { statusHistory: true } });
    expect(order).toMatchObject({ status: "PAID", paymentStatus: "PAID" });
    expect(order.statusHistory.filter((h) => h.toStatus === "PAID")).toHaveLength(1);
  });

  it("returns a failed payment to awaiting payment so the customer can retry", async () => {
    const { res, payment } = await onlineOrder();
    await prisma.mockPaymentSession.update({ where: { reference: payment.reference }, data: { status: "failed" } });
    expect((await confirmPayment(payment.reference)).outcome).toBe("failed");
    const order = await prisma.order.findUniqueOrThrow({ where: { id: res.orderId } });
    expect(order).toMatchObject({ status: "PENDING_PAYMENT", paymentStatus: "FAILED" });
  });

  it("ignores unknown payment references", async () => {
    expect(await confirmPayment("NOPE-123")).toEqual({ outcome: "failed", orderId: null });
  });
});
