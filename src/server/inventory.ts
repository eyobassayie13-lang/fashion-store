import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { InventoryReason } from "@/generated/prisma/enums";

type Tx = Prisma.TransactionClient;

export class OutOfStockError extends Error {
  constructor(public variantId: string, message = "This item is no longer available in the requested quantity.") {
    super(message);
  }
}
export class InventoryError extends Error {}

async function log(
  tx: Tx,
  variantId: string,
  reason: InventoryReason,
  stockDelta: number,
  reservedDelta: number,
  opts: { note?: string | null; orderId?: string | null; actorId?: string | null } = {},
) {
  const v = await tx.productVariant.findUniqueOrThrow({
    where: { id: variantId },
    select: { stockQuantity: true, reservedQuantity: true },
  });
  await tx.inventoryMovement.create({
    data: {
      variantId,
      reason,
      stockDelta,
      reservedDelta,
      stockAfter: v.stockQuantity,
      reservedAfter: v.reservedQuantity,
      note: opts.note ?? null,
      orderId: opts.orderId ?? null,
      actorId: opts.actorId ?? null,
    },
  });
}

/**
 * Reserves units for an order. The conditional UPDATE is atomic in Postgres, so two
 * customers checking out the last unit at the same moment cannot both succeed.
 */
export async function reserveStock(tx: Tx, variantId: string, qty: number, orderId: string) {
  if (!Number.isInteger(qty) || qty <= 0) throw new InventoryError("Invalid quantity.");
  const updated = await tx.$executeRaw`
    UPDATE "ProductVariant"
       SET "reservedQuantity" = "reservedQuantity" + ${qty}, "updatedAt" = now()
     WHERE "id" = ${variantId}
       AND "isActive" = true
       AND "stockQuantity" - "reservedQuantity" >= ${qty}`;
  if (updated !== 1) throw new OutOfStockError(variantId);
  await log(tx, variantId, "RESERVED", 0, qty, { orderId });
}

/** Returns reserved units to available stock (order cancelled before dispatch). */
export async function releaseStock(tx: Tx, variantId: string, qty: number, orderId: string, note?: string) {
  const updated = await tx.$executeRaw`
    UPDATE "ProductVariant"
       SET "reservedQuantity" = "reservedQuantity" - ${qty}, "updatedAt" = now()
     WHERE "id" = ${variantId} AND "reservedQuantity" >= ${qty}`;
  if (updated !== 1) throw new InventoryError("Reserved quantity is lower than expected; check the inventory history.");
  await log(tx, variantId, "RELEASED", 0, -qty, { orderId, note });
}

/** Goods leave the warehouse: reserved units become sold units. */
export async function commitSoldStock(tx: Tx, variantId: string, qty: number, orderId: string) {
  const updated = await tx.$executeRaw`
    UPDATE "ProductVariant"
       SET "reservedQuantity" = "reservedQuantity" - ${qty},
           "stockQuantity" = "stockQuantity" - ${qty},
           "updatedAt" = now()
     WHERE "id" = ${variantId} AND "reservedQuantity" >= ${qty} AND "stockQuantity" >= ${qty}`;
  if (updated !== 1) throw new InventoryError("Reserved quantity is lower than expected; check the inventory history.");
  await log(tx, variantId, "SOLD", -qty, -qty, { orderId });
}

/** Adds units back to stock (restock, or a return that can be resold). */
export async function addStock(
  tx: Tx,
  variantId: string,
  qty: number,
  reason: Extract<InventoryReason, "RESTOCK" | "RETURNED" | "INITIAL">,
  opts: { note?: string | null; orderId?: string | null; actorId?: string | null } = {},
) {
  if (!Number.isInteger(qty) || qty <= 0) throw new InventoryError("Quantity must be a positive whole number.");
  await tx.productVariant.update({
    where: { id: variantId },
    data: { stockQuantity: { increment: qty } },
  });
  await log(tx, variantId, reason, qty, 0, opts);
}

/**
 * Sets the counted stock level (stock-take) or removes damaged units.
 * Stock can never drop below what is already reserved for open orders.
 */
export async function setStockLevel(
  tx: Tx,
  variantId: string,
  newStock: number,
  reason: Extract<InventoryReason, "ADJUSTMENT" | "DAMAGE">,
  opts: { note?: string | null; actorId?: string | null } = {},
) {
  if (!Number.isInteger(newStock) || newStock < 0) throw new InventoryError("Stock must be zero or a positive whole number.");
  const v = await tx.productVariant.findUniqueOrThrow({
    where: { id: variantId },
    select: { stockQuantity: true, reservedQuantity: true },
  });
  if (newStock < v.reservedQuantity) {
    throw new InventoryError(
      `${v.reservedQuantity} unit(s) are reserved for open orders, so stock cannot be set below that.`,
    );
  }
  const delta = newStock - v.stockQuantity;
  if (delta === 0) return;
  await tx.productVariant.update({ where: { id: variantId }, data: { stockQuantity: newStock } });
  await log(tx, variantId, reason, delta, 0, opts);
}

export function available(v: { stockQuantity: number; reservedQuantity: number; isActive?: boolean }): number {
  if (v.isActive === false) return 0;
  return Math.max(0, v.stockQuantity - v.reservedQuantity);
}
