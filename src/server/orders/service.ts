import "server-only";
import { prisma } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import type { OrderStatus } from "@/generated/prisma/enums";
import { brand } from "@/config/brand";
import { humanCode, randomToken } from "@/lib/tokens";
import { computeLineAccounting, AccountingError } from "@/server/accounting";
import { computeTotals, deliveryFeeFor, evaluateDiscount } from "@/server/pricing";
import { addStock, commitSoldStock, releaseStock, reserveStock, OutOfStockError } from "@/server/inventory";
import { checkTransition, commitsStock, releasesReservation, type Actor } from "@/server/orders/state-machine";
import { getProvider, isProviderUsable, paymentOptions } from "@/server/payments";
import { getSettings } from "@/server/settings";
import type { CheckoutInput } from "@/lib/validation";
import { isSellable } from "@/server/visibility";
import { isDemoMode } from "@/config/demo";

export class CheckoutError extends Error {}
export const MAX_OPEN_ORDERS_PER_PHONE = 3;
export class TransitionError extends Error {}

type Tx = Prisma.TransactionClient;

export type PlaceOrderResult = { orderId: string; orderNumber: string; accessToken: string; checkoutUrl: string | null };

/**
 * Turns the current cart into an order.
 * - Prices, discounts, delivery fees and stock are all recomputed on the server.
 * - Stock is reserved atomically inside the same transaction that creates the order.
 * - The idempotency key makes repeated submissions return the same order.
 */
export async function placeOrder(input: CheckoutInput, cartId: string, userId: string | null): Promise<PlaceOrderResult> {
  const existing = await prisma.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
  if (existing) return resumeExisting(existing);

  const settings = await getSettings();
  const allowedMethods = paymentOptions(settings).map((o) => o.method);
  if (!allowedMethods.includes(input.paymentMethod)) throw new CheckoutError("This payment method is not available.");

  // Unconfirmed orders hold stock; cap them per phone number so stock cannot be hoarded.
  const open = await prisma.order.count({ where: { phone: input.phone, status: { in: ["PENDING_PAYMENT", "PAYMENT_PENDING"] } } });
  if (open >= MAX_OPEN_ORDERS_PER_PHONE) {
    throw new CheckoutError("You already have orders waiting for confirmation. Please contact us or wait until they are confirmed.");
  }

  const zone = await prisma.deliveryZone.findUnique({ where: { id: input.deliveryZoneId } });
  if (!zone || !zone.isActive) throw new CheckoutError("We do not deliver to the selected area yet.");

  let created: { id: string; orderNumber: string; accessToken: string };
  try {
    created = await prisma.$transaction(
      async (tx) => {
        const cart = await tx.cart.findUnique({
          where: { id: cartId },
          select: {
            discountCode: true,
            items: {
              select: {
                quantity: true,
                variant: {
                  select: {
                    id: true,
                    sku: true,
                    size: true,
                    color: true,
                    isActive: true,
                    product: {
                      select: {
                        id: true,
                        slug: true,
                        name: true,
                        status: true,
                        isSample: true,
                        priceCents: true,
                        source: true,
                        unitCostCents: true,
                        supplier: { select: { id: true, name: true, isActive: true } },
                        agreement: { select: { type: true, commissionBps: true, status: true, effectiveFrom: true, effectiveTo: true } },
                        images: { select: { url: true }, orderBy: { position: "asc" }, take: 1 },
                      },
                    },
                  },
                },
              },
            },
          },
        });
        if (!cart || cart.items.length === 0) throw new CheckoutError("Your bag is empty.");

        const lines = cart.items.map((item) => {
          const p = item.variant.product;
          if (!isSellable(p) || !item.variant.isActive)
            throw new CheckoutError(`${p.name} is no longer available. Please remove it from your bag.`);
          const acct = computeLineAccounting({
            source: p.source,
            agreementType: p.agreement?.type ?? null,
            commissionBps: p.agreement?.commissionBps ?? null,
            unitCostCents: p.unitCostCents,
            unitPriceCents: p.priceCents,
            quantity: item.quantity,
          });
          return { item, p, acct };
        });

        const pricedLines = lines.map((l) => ({ unitPriceCents: l.p.priceCents, quantity: l.item.quantity }));
        const subtotal = pricedLines.reduce((s, l) => s + l.unitPriceCents * l.quantity, 0);
        if (input.expectedSubtotalCents != null && input.expectedSubtotalCents !== subtotal) {
          throw new CheckoutError("Prices in your bag changed while you were checking out. Please review the updated total and place your order again.");
        }

        let discountCents = 0;
        let discountCodeId: string | null = null;
        if (cart.discountCode) {
          const rule = await tx.discountCode.findUnique({ where: { code: cart.discountCode } });
          const result = evaluateDiscount(rule, subtotal);
          if (!result.ok) throw new CheckoutError(`Discount code ${cart.discountCode}: ${result.reason} Remove it to continue.`);
          // Claim one use atomically so a limited code cannot be over-used by parallel checkouts.
          const claimed = await tx.$executeRaw`
            UPDATE "DiscountCode" SET "usedCount" = "usedCount" + 1
             WHERE "id" = ${rule!.id} AND ("maxUses" IS NULL OR "usedCount" < "maxUses")`;
          if (claimed !== 1) throw new CheckoutError("This discount code has just reached its usage limit.");
          discountCents = result.discountCents;
          discountCodeId = rule!.id;
        }

        const fee = deliveryFeeFor(zone, subtotal - discountCents);
        if (fee == null) throw new CheckoutError("We do not deliver to the selected area yet.");
        const totals = computeTotals(pricedLines, discountCents, fee);

        const orderNumber = await uniqueOrderNumber(tx);
        const order = await tx.order.create({
          data: {
            orderNumber,
            accessToken: randomToken(24),
            idempotencyKey: input.idempotencyKey,
            userId,
            status: "PENDING_PAYMENT",
            isDemo: isDemoMode(),
            paymentMethod: input.paymentMethod,
            paymentStatus: "UNPAID",
            customerName: input.customerName,
            phone: input.phone,
            email: input.email,
            city: zone.city,
            subcity: zone.name,
            addressLine: input.addressLine,
            deliveryInstructions: input.deliveryInstructions,
            customerNotes: input.customerNotes,
            deliveryZoneId: zone.id,
            deliveryEstimate: zone.estimate,
            subtotalCents: totals.subtotalCents,
            discountCents: totals.discountCents,
            deliveryFeeCents: totals.deliveryFeeCents,
            totalCents: totals.totalCents,
            discountCodeId,
            discountCodeText: discountCodeId ? cart.discountCode : null,
            items: {
              create: lines.map(({ item, p, acct }) => ({
                productId: p.id,
                variantId: item.variant.id,
                productName: p.name,
                productSlug: p.slug,
                imageUrl: p.images[0]?.url ?? null,
                sku: item.variant.sku,
                size: item.variant.size,
                color: item.variant.color,
                unitPriceCents: p.priceCents,
                quantity: item.quantity,
                lineTotalCents: acct.lineTotalCents,
                source: p.source,
                supplierId: p.supplier?.id ?? null,
                supplierName: p.supplier?.name ?? null,
                agreementType: p.source === "PARTNER" ? (p.agreement?.type ?? null) : null,
                commissionBps: p.source === "PARTNER" ? (p.agreement?.commissionBps ?? null) : null,
                unitCostCents: p.unitCostCents,
                supplierPayoutCents: acct.supplierPayoutCents,
                businessRevenueCents: acct.businessRevenueCents,
                costCents: acct.costCents,
              })),
            },
            statusHistory: {
              create: { fromStatus: null, toStatus: "PENDING_PAYMENT", note: "Order placed", actorLabel: "Customer" },
            },
            shipment: { create: { status: "PENDING" } },
          },
          select: { id: true, orderNumber: true, accessToken: true },
        });

        for (const { item } of lines) await reserveStock(tx, item.variant.id, item.quantity, order.id);

        await tx.cartItem.deleteMany({ where: { cartId } });
        await tx.cart.update({ where: { id: cartId }, data: { discountCode: null } });

        if (userId && input.saveAddress) {
          const count = await tx.address.count({ where: { userId } });
          await tx.address.create({
            data: {
              userId,
              recipient: input.customerName,
              phone: input.phone,
              city: zone.city,
              subcity: zone.name,
              addressLine: input.addressLine,
              instructions: input.deliveryInstructions,
              isDefault: count === 0,
            },
          });
        }
        return order;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 15000 },
    );
  } catch (e) {
    if (e instanceof OutOfStockError) {
      throw new CheckoutError("Sorry — one of the items in your bag has just sold out in your size. Please review your bag.");
    }
    if (e instanceof AccountingError) throw new CheckoutError("One of the items is temporarily unavailable. Please contact us.");
    // Two simultaneous submissions with the same key: the loser returns the winner's order.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const dup = await prisma.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
      if (dup) return resumeExisting(dup);
    }
    throw e;
  }

  if (input.paymentMethod === "CASH_ON_DELIVERY") {
    return { orderId: created.id, orderNumber: created.orderNumber, accessToken: created.accessToken, checkoutUrl: null };
  }
  const checkoutUrl = await startOnlinePayment(created.id);
  return { orderId: created.id, orderNumber: created.orderNumber, accessToken: created.accessToken, checkoutUrl };
}

async function resumeExisting(order: { id: string; orderNumber: string; accessToken: string; paymentMethod: string; status: string }) {
  let checkoutUrl: string | null = null;
  if (order.paymentMethod !== "CASH_ON_DELIVERY" && order.status === "PAYMENT_PENDING") {
    const p = await prisma.payment.findFirst({
      where: { orderId: order.id, status: { in: ["INITIATED", "PENDING"] } },
      orderBy: { createdAt: "desc" },
    });
    checkoutUrl = p?.checkoutUrl ?? null;
  }
  return { orderId: order.id, orderNumber: order.orderNumber, accessToken: order.accessToken, checkoutUrl };
}

async function uniqueOrderNumber(tx: Tx): Promise<string> {
  for (let i = 0; i < 5; i++) {
    const candidate = `${brand.orderPrefix}-${humanCode(6)}`;
    const clash = await tx.order.findUnique({ where: { orderNumber: candidate }, select: { id: true } });
    if (!clash) return candidate;
  }
  throw new Error("Could not allocate an order number.");
}

/** Creates a payment with the order's provider and moves the order to PAYMENT_PENDING. */
export async function startOnlinePayment(orderId: string): Promise<string> {
  const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
  if (order.status !== "PENDING_PAYMENT") throw new CheckoutError("This order is not awaiting payment.");
  const provider = getProvider(order.paymentMethod);
  if (!provider || !isProviderUsable(provider)) throw new CheckoutError("Online payment is not available right now.");

  const reference = `${order.orderNumber}-${humanCode(8)}`;
  const payment = await prisma.payment.create({
    data: { orderId, provider: order.paymentMethod, reference, amountCents: order.totalCents, status: "INITIATED" },
  });
  const result = await provider.initiate({
    reference,
    amountCents: order.totalCents,
    currency: "ETB",
    orderNumber: order.orderNumber,
    customer: { name: order.customerName, phone: order.phone, email: order.email },
    returnUrl: `${brand.siteUrl}/checkout/return?reference=${encodeURIComponent(reference)}`,
    callbackUrl: `${brand.siteUrl}/api/payments/webhook/${order.paymentMethod.toLowerCase()}`,
  });
  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "PENDING", checkoutUrl: result.checkoutUrl, providerReference: result.providerReference ?? null },
    });
    await tx.order.update({ where: { id: orderId }, data: { paymentStatus: "PENDING" } });
    await applyTransition(tx, orderId, "PAYMENT_PENDING", { actor: "system", note: `Payment started (${provider.label})` });
  });
  return result.checkoutUrl;
}

export type ConfirmOutcome = "paid" | "already-paid" | "failed" | "pending" | "paid-after-cancellation" | "mismatch";

/**
 * Asks the provider for the real payment state and applies it. Safe to call any number
 * of times (return page, webhook retries): a payment is only applied once.
 */
export async function confirmPayment(reference: string): Promise<{ outcome: ConfirmOutcome; orderId: string | null }> {
  const payment = await prisma.payment.findUnique({ where: { reference } });
  if (!payment) return { outcome: "failed", orderId: null };
  if (payment.status === "SUCCEEDED") return { outcome: "already-paid", orderId: payment.orderId };

  const provider = getProvider(payment.provider);
  if (!provider) return { outcome: "failed", orderId: payment.orderId };
  const result = await provider.verify(reference);

  if (result.status === "PENDING") return { outcome: "pending", orderId: payment.orderId };

  if (result.status === "FAILED") {
    await prisma.$transaction(async (tx) => {
      const changed = await tx.payment.updateMany({
        where: { id: payment.id, status: { in: ["INITIATED", "PENDING"] } },
        data: { status: "FAILED", failureReason: result.failureReason ?? "Payment failed", verifiedAt: new Date() },
      });
      if (changed.count === 0) return;
      const order = await lockOrder(tx, payment.orderId);
      if (order.status === "PAYMENT_PENDING") {
        await tx.order.update({ where: { id: order.id }, data: { paymentStatus: "FAILED" } });
        await applyTransition(tx, order.id, "PENDING_PAYMENT", { actor: "system", note: "Payment failed or was cancelled" });
      }
    });
    return { outcome: "failed", orderId: payment.orderId };
  }

  // SUCCEEDED: the amount and currency must match what we asked for.
  if (result.amountCents !== payment.amountCents || (result.currency && result.currency !== "ETB")) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { failureReason: `Amount mismatch: expected ${payment.amountCents}, provider reported ${result.amountCents}` },
    });
    await prisma.orderNote.create({
      data: { orderId: payment.orderId, body: `Payment ${reference} reported an unexpected amount. Investigate before fulfilling.`, authorName: "System" },
    });
    return { outcome: "mismatch", orderId: payment.orderId };
  }

  return prisma.$transaction(async (tx) => {
    const changed = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: "SUCCEEDED" } },
      data: { status: "SUCCEEDED", verifiedAt: new Date(), providerReference: result.providerReference ?? payment.providerReference },
    });
    if (changed.count === 0) return { outcome: "already-paid" as const, orderId: payment.orderId };

    const order = await lockOrder(tx, payment.orderId);
    await tx.order.update({ where: { id: order.id }, data: { paymentStatus: "PAID" } });
    if (order.status === "PENDING_PAYMENT") {
      await applyTransition(tx, order.id, "PAYMENT_PENDING", { actor: "system", note: "Late payment confirmation" });
    }
    if (order.status === "PENDING_PAYMENT" || order.status === "PAYMENT_PENDING") {
      await applyTransition(tx, order.id, "PAID", { actor: "system", note: `Payment verified with ${provider.label}` });
      return { outcome: "paid" as const, orderId: order.id };
    }
    await tx.orderNote.create({
      data: {
        orderId: order.id,
        body: `Payment ${reference} succeeded after the order was ${order.status.toLowerCase()}. A refund is required.`,
        authorName: "System",
      },
    });
    return { outcome: "paid-after-cancellation" as const, orderId: order.id };
  });
}

async function lockOrder(tx: Tx, orderId: string) {
  // Row lock: concurrent transitions on the same order are serialised.
  await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${orderId} FOR UPDATE`;
  return tx.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { items: true },
  });
}

export type TransitionOptions = {
  actor: Actor;
  actorId?: string | null;
  actorLabel?: string | null;
  note?: string | null;
  cashCollected?: boolean;
  restock?: boolean;
};

/** Validates and applies one status change with its inventory and payment side effects. */
export async function applyTransition(tx: Tx, orderId: string, to: OrderStatus, opts: TransitionOptions) {
  const order = await lockOrder(tx, orderId);
  const check = checkTransition(order.status, to, {
    actor: opts.actor,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    cashCollected: opts.cashCollected,
  });
  if (!check.ok) throw new TransitionError(check.reason);

  const now = new Date();
  const data: Prisma.OrderUpdateInput = { status: to };

  if (releasesReservation(order.status, to)) {
    for (const item of order.items) {
      if (item.variantId) await releaseStock(tx, item.variantId, item.quantity, order.id, "Order cancelled");
    }
  }
  if (commitsStock(to)) {
    for (const item of order.items) {
      if (item.variantId) await commitSoldStock(tx, item.variantId, item.quantity, order.id);
    }
    await tx.shipment.updateMany({ where: { orderId }, data: { status: "OUT_FOR_DELIVERY", dispatchedAt: now } });
  }
  if (to === "CANCELLED") data.cancelledAt = now;
  if (to === "DELIVERED" && order.status === "SHIPPED") {
    data.deliveredAt = now;
    if (order.paymentMethod === "CASH_ON_DELIVERY") data.paymentStatus = "PAID";
    await tx.shipment.updateMany({ where: { orderId }, data: { status: "DELIVERED", deliveredAt: now } });
    for (const item of order.items) {
      if (item.productId) await tx.product.update({ where: { id: item.productId }, data: { salesCount: { increment: item.quantity } } });
    }
  }
  if (to === "RETURNED") {
    if (order.status === "SHIPPED") await tx.shipment.updateMany({ where: { orderId }, data: { status: "FAILED" } });
    if (opts.restock) {
      // Items already restocked from individual return requests must not be added twice.
      const already = await tx.inventoryMovement.groupBy({
        by: ["variantId"],
        where: { orderId, reason: "RETURNED" },
        _sum: { stockDelta: true },
      });
      const restocked = new Map(already.map((r) => [r.variantId, r._sum.stockDelta ?? 0]));
      for (const item of order.items) {
        if (!item.variantId) continue;
        const remaining = item.quantity - (restocked.get(item.variantId) ?? 0);
        restocked.set(item.variantId, Math.max(0, (restocked.get(item.variantId) ?? 0) - item.quantity));
        if (remaining > 0) {
          await addStock(tx, item.variantId, remaining, "RETURNED", { orderId, actorId: opts.actorId, note: "Returned to stock" });
        }
      }
    }
  }
  if (to === "REFUNDED") data.paymentStatus = "REFUNDED";

  await tx.order.update({ where: { id: orderId }, data });
  await tx.orderStatusHistory.create({
    data: {
      orderId,
      fromStatus: order.status,
      toStatus: to,
      note: opts.note ?? null,
      actorId: opts.actorId ?? null,
      actorLabel: opts.actorLabel ?? (opts.actor === "system" ? "System" : opts.actor === "customer" ? "Customer" : "Admin"),
    },
  });
}

export async function transitionOrder(orderId: string, to: OrderStatus, opts: TransitionOptions) {
  return prisma.$transaction((tx) => applyTransition(tx, orderId, to, opts), { timeout: 15000 });
}

/**
 * Cancels online-payment orders that were never paid within the configured window, releasing
 * their stock. Payments still marked pending are verified with the provider first.
 */
export async function expireUnpaidOrders(): Promise<number> {
  const settings = await getSettings();
  const cutoff = new Date(Date.now() - settings.unpaidOrderTimeoutMinutes * 60 * 1000);
  const stale = await prisma.order.findMany({
    where: {
      paymentMethod: { not: "CASH_ON_DELIVERY" },
      status: { in: ["PENDING_PAYMENT", "PAYMENT_PENDING"] },
      createdAt: { lt: cutoff },
    },
    select: { id: true, payments: { where: { status: { in: ["INITIATED", "PENDING"] } }, select: { reference: true } } },
    take: 50,
  });
  let cancelled = 0;
  for (const o of stale) {
    for (const p of o.payments) {
      try {
        await confirmPayment(p.reference);
      } catch {
        /* provider unreachable: leave for the next run */
      }
    }
    try {
      const fresh = await prisma.order.findUnique({ where: { id: o.id }, select: { status: true } });
      if (fresh && (fresh.status === "PENDING_PAYMENT" || fresh.status === "PAYMENT_PENDING")) {
        await transitionOrder(o.id, "CANCELLED", { actor: "system", note: "Payment not completed in time" });
        cancelled++;
      }
    } catch {
      /* status changed concurrently */
    }
  }
  return cancelled;
}
