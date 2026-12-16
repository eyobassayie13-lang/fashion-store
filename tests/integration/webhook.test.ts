import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { placeOrder } from "@/server/orders/service";
import { POST } from "@/app/api/payments/webhook/[provider]/route";
import { cartWith, checkout, resetDb, seedBasics } from "./helpers";

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

const call = (body: object, signature = "mock-dev-secret", provider = "mock") =>
  POST(new Request(`http://localhost/api/payments/webhook/${provider}`, { method: "POST", headers: { "x-mock-signature": signature, "content-type": "application/json" }, body: JSON.stringify(body) }), {
    params: Promise.resolve({ provider }),
  } as never);

async function pendingOnlineOrder() {
  const { variant, zone } = await seedBasics();
  const res = await placeOrder(checkout(zone.id, { paymentMethod: "MOCK" }), (await cartWith(variant.id, 1)).id, null);
  const payment = await prisma.payment.findFirstOrThrow({ where: { orderId: res.orderId } });
  return { res, payment };
}

describe("payment webhook", () => {
  it("rejects callbacks with a bad signature", async () => {
    const { payment } = await pendingOnlineOrder();
    const r = await call({ event_id: "e1", reference: payment.reference }, "wrong");
    expect(r.status).toBe(401);
    expect(await prisma.paymentEvent.count()).toBe(0);
  });

  it("does not trust the callback body: an unpaid session stays unpaid", async () => {
    const { res, payment } = await pendingOnlineOrder();
    const r = await call({ event_id: "e2", reference: payment.reference, status: "success" });
    expect(await r.json()).toMatchObject({ ok: true, outcome: "pending" });
    expect((await prisma.order.findUniqueOrThrow({ where: { id: res.orderId } })).paymentStatus).not.toBe("PAID");
  });

  it("applies a verified payment once and ignores duplicate deliveries", async () => {
    const { res, payment } = await pendingOnlineOrder();
    await prisma.mockPaymentSession.update({ where: { reference: payment.reference }, data: { status: "success" } });
    const first = await call({ event_id: "e3", reference: payment.reference });
    const dup = await call({ event_id: "e3", reference: payment.reference });
    expect(await first.json()).toMatchObject({ outcome: "paid" });
    expect(await dup.json()).toMatchObject({ duplicate: true });
    const again = await call({ event_id: "e4", reference: payment.reference });
    expect(await again.json()).toMatchObject({ outcome: "already-paid" });
    const order = await prisma.order.findUniqueOrThrow({ where: { id: res.orderId }, include: { statusHistory: true } });
    expect(order.status).toBe("PAID");
    expect(order.statusHistory.filter((h) => h.toStatus === "PAID")).toHaveLength(1);
  });

  it("returns 404 for providers that are not configured", async () => {
    const r = await call({}, "x", "chapa");
    expect(r.status).toBe(404);
  });
});
