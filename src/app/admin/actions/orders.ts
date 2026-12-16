"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { back, f } from "@/server/admin/form";
import { transitionOrder, TransitionError } from "@/server/orders/service";
import { ORDER_STATUSES, type OrderStatusT } from "@/server/orders/state-machine";
import { normalizePhone } from "@/lib/phone";
import { addStock } from "@/server/inventory";
import type { ReturnStatus, ShipmentStatus } from "@/generated/prisma/client";

export async function changeOrderStatus(fd: FormData) {
  const admin = await requireAdmin();
  const id = f.str(fd, "id");
  const to = f.str(fd, "to") as OrderStatusT;
  const url = `/admin/orders/${id}`;
  if (!ORDER_STATUSES.includes(to)) back(url, "error", "Unknown status.");
  try {
    await transitionOrder(id, to, {
      actor: "admin",
      actorId: admin.id,
      actorLabel: admin.name,
      note: f.opt(fd, "note", 500),
      cashCollected: f.bool(fd, "cashCollected"),
      restock: f.bool(fd, "restock"),
    });
  } catch (e) {
    if (e instanceof TransitionError) back(url, "error", e.message);
    throw e;
  }
  revalidatePath(url);
  revalidatePath("/admin/orders");
  back(url, "ok", "Order updated.");
}

export async function addOrderNote(fd: FormData) {
  const admin = await requireAdmin();
  const id = f.str(fd, "id");
  const body = f.str(fd, "body", 2000);
  if (!body) back(`/admin/orders/${id}`, "error", "Write a note first.");
  await prisma.orderNote.create({ data: { orderId: id, body, authorId: admin.id, authorName: admin.name } });
  back(`/admin/orders/${id}`, "ok", "Note added.");
}

const SHIPMENT_STATUSES: ShipmentStatus[] = ["PENDING", "ASSIGNED", "OUT_FOR_DELIVERY", "DELIVERED", "FAILED"];

/** Courier and tracking details. Shipment status follows the order status; only PENDING/ASSIGNED are set here. */
export async function saveShipment(fd: FormData) {
  await requireAdmin();
  const id = f.str(fd, "id");
  const url = `/admin/orders/${id}`;
  const rawPhone = f.opt(fd, "courierPhone", 30);
  const courierPhone = rawPhone ? normalizePhone(rawPhone) : null;
  if (rawPhone && !courierPhone) back(url, "error", "Enter a valid courier phone number.");
  const status = f.str(fd, "status") as ShipmentStatus;
  const current = await prisma.shipment.findUnique({ where: { orderId: id } });
  const nextStatus = SHIPMENT_STATUSES.includes(status) && (status === "PENDING" || status === "ASSIGNED") && current && ["PENDING", "ASSIGNED"].includes(current.status) ? status : current?.status ?? "PENDING";
  const data = {
    provider: f.opt(fd, "provider", 80),
    courierName: f.opt(fd, "courierName", 80),
    courierPhone,
    trackingReference: f.opt(fd, "trackingReference", 80),
    deliveryCostCents: f.birr(fd, "deliveryCost"),
    notes: f.opt(fd, "notes", 500),
    status: nextStatus,
    ...(nextStatus === "ASSIGNED" && current?.status !== "ASSIGNED" ? { assignedAt: new Date() } : {}),
  };
  await prisma.shipment.upsert({ where: { orderId: id }, create: { orderId: id, ...data }, update: data });
  back(url, "ok", "Delivery details saved.");
}

/**
 * Records a refund made outside the system (telebirr, bank transfer, cash) or through a
 * provider dashboard. Marks the order REFUNDED when the full amount has been returned.
 */
export async function recordRefund(fd: FormData) {
  const admin = await requireAdmin();
  const id = f.str(fd, "id");
  const url = `/admin/orders/${id}`;
  const amountCents = f.birr(fd, "amount");
  const method = f.str(fd, "method", 60);
  if (amountCents == null || amountCents <= 0) back(url, "error", "Enter the refunded amount.");
  if (!method) back(url, "error", "Enter how the refund was paid.");
  const order = await prisma.order.findUnique({ where: { id }, include: { refunds: true } });
  if (!order) back("/admin/orders", "error", "Order not found.");
  if (order.paymentStatus !== "PAID" && order.paymentStatus !== "PARTIALLY_REFUNDED") back(url, "error", "Only paid orders can be refunded.");
  const already = order.refunds.reduce((n, r) => n + r.amountCents, 0);
  if (already + amountCents > order.totalCents) back(url, "error", "Refunds cannot exceed the order total.");

  const full = already + amountCents === order.totalCents;
  await prisma.$transaction(async (tx) => {
    await tx.refund.create({ data: { orderId: id, amountCents, method, reference: f.opt(fd, "reference", 120), reason: f.opt(fd, "reason", 500), actorId: admin.id } });
    if (!full) await tx.order.update({ where: { id }, data: { paymentStatus: "PARTIALLY_REFUNDED" } });
  });
  if (full && (order.status === "RETURNED" || order.status === "CANCELLED")) {
    try {
      await transitionOrder(id, "REFUNDED", { actor: "admin", actorId: admin.id, actorLabel: admin.name, note: `Refunded via ${method}` });
    } catch (e) {
      if (!(e instanceof TransitionError)) throw e;
    }
  } else if (full) {
    await prisma.order.update({ where: { id }, data: { paymentStatus: "REFUNDED" } });
  }
  back(url, "ok", full ? "Full refund recorded." : "Partial refund recorded.");
}

const RETURN_STATUSES: ReturnStatus[] = ["REQUESTED", "APPROVED", "REJECTED", "RECEIVED", "COMPLETED"];

export async function updateReturnRequest(fd: FormData) {
  const admin = await requireAdmin();
  const id = f.str(fd, "id");
  const status = f.str(fd, "status") as ReturnStatus;
  const returnTo = f.str(fd, "returnTo").startsWith("/admin/") ? f.str(fd, "returnTo") : "/admin/returns";
  if (!RETURN_STATUSES.includes(status)) back(returnTo, "error", "Unknown status.");
  const restock = f.bool(fd, "restock");
  const rr = await prisma.$transaction(async (tx) => {
    const current = await tx.returnRequest.findUniqueOrThrow({ where: { id }, include: { orderItem: { select: { variantId: true } } } });
    const updated = await tx.returnRequest.update({
      where: { id },
      data: {
        status,
        resolutionNote: f.opt(fd, "resolutionNote", 1000),
        reviewedById: admin.id,
        resolvedAt: status === "COMPLETED" || status === "REJECTED" ? new Date() : null,
      },
    });
    // Put the returned units back on sale once, when the item physically arrives.
    const arrivedNow = status === "RECEIVED" && !["RECEIVED", "COMPLETED"].includes(current.status);
    if (arrivedNow && restock && current.orderItem.variantId) {
      await addStock(tx, current.orderItem.variantId, current.quantity, "RETURNED", { orderId: current.orderId, actorId: admin.id, note: "Return received" });
    }
    await tx.orderNote.create({
      data: {
        orderId: current.orderId,
        body: `${current.type === "EXCHANGE" ? "Exchange" : "Return"} request marked ${status.toLowerCase()}${arrivedNow && restock ? " and the item was restocked" : ""}.`,
        authorId: admin.id,
        authorName: admin.name,
      },
    });
    return updated;
  });
  revalidatePath(`/admin/orders/${rr.orderId}`);
  back(returnTo, "ok", "Return request updated. Use the order’s status controls to restock or refund.");
}
