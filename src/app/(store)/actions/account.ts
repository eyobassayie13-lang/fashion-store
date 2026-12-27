"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, requireUser } from "@/lib/auth/session";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  addressSchema,
  fieldErrors,
  formToObject,
  optionalEmail,
  passwordSchema,
  returnRequestSchema,
  reviewSchema,
  type FormState,
} from "@/lib/validation";
import { getSettings } from "@/server/settings";
import { transitionOrder, TransitionError } from "@/server/orders/service";

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = z
    .object({ name: z.string().trim().min(2, "Enter your name.").max(120), email: optionalEmail })
    .safeParse({ name: formData.get("name"), email: formData.get("email") ?? "" });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  if (parsed.data.email) {
    const clash = await prisma.user.findFirst({ where: { email: parsed.data.email, id: { not: user.id } } });
    if (clash) return { errors: { email: "This email is used by another account." } };
  }
  await prisma.user.update({ where: { id: user.id }, data: parsed.data });
  revalidatePath("/account");
  return { ok: true, message: "Profile updated." };
}

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = z
    .object({ current: z.string().min(1, "Enter your current password."), next: passwordSchema, confirm: z.string() })
    .refine((d) => d.next === d.confirm, { message: "Passwords do not match.", path: ["confirm"] })
    .safeParse({ current: formData.get("current"), next: formData.get("next"), confirm: formData.get("confirm") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const record = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await verifyPassword(parsed.data.current, record.passwordHash))) return { errors: { current: "Current password is incorrect." } };
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(parsed.data.next) } }),
    // Sign out other devices after a password change.
    prisma.session.deleteMany({ where: { userId: user.id } }),
  ]);
  redirect("/login?changed=1");
}

export async function saveAddress(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = formToObject(formData, ["isDefault"]);
  const parsed = addressSchema.safeParse(raw);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, String(v)])) };
  const id = String(formData.get("id") ?? "");
  await prisma.$transaction(async (tx) => {
    if (parsed.data.isDefault) await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
    if (id) {
      // Scoped by userId so one customer cannot edit another's address.
      const owned = await tx.address.findFirst({ where: { id, userId: user.id } });
      if (!owned) return;
      await tx.address.update({ where: { id }, data: { ...parsed.data, isDefault: !!parsed.data.isDefault } });
    } else {
      const count = await tx.address.count({ where: { userId: user.id } });
      await tx.address.create({ data: { ...parsed.data, userId: user.id, isDefault: !!parsed.data.isDefault || count === 0 } });
    }
  });
  revalidatePath("/account/addresses");
  return { ok: true, message: "Address saved." };
}

export async function deleteAddress(formData: FormData): Promise<void> {
  const user = await requireUser();
  await prisma.address.deleteMany({ where: { id: String(formData.get("id") ?? ""), userId: user.id } });
  revalidatePath("/account/addresses");
}

export async function submitReview(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Please sign in to write a review." };
  const parsed = reviewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const d = parsed.data;

  // Verified purchase: the customer must have received this product in one of their own orders.
  const purchased = await prisma.orderItem.findFirst({
    where: { productId: d.productId, order: { userId: user.id, status: { in: ["DELIVERED", "RETURN_REQUESTED"] } } },
    select: { id: true },
  });
  if (!purchased) return { message: "Only customers who have received this product can review it." };
  const existing = await prisma.review.findUnique({ where: { userId_productId: { userId: user.id, productId: d.productId } } });
  if (existing) return { message: "You have already reviewed this product." };

  try {
    await prisma.review.create({
      data: { productId: d.productId, userId: user.id, orderItemId: purchased.id, rating: d.rating, title: d.title, body: d.body, sizeWorn: d.sizeWorn },
    });
  } catch (e) {
    // Double submit: the unique (user, product) constraint already holds a review.
    if ((e as { code?: string }).code === "P2002") return { message: "You have already reviewed this product." };
    throw e;
  }
  return { ok: true, message: "Thank you. Your review will appear once our team has checked it." };
}

export async function requestReturn(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const settings = await getSettings();
  const parsed = returnRequestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const d = parsed.data;

  const item = await prisma.orderItem.findFirst({
    where: { id: d.orderItemId, order: { userId: user.id } },
    include: { order: true, returnRequests: { where: { status: { notIn: ["REJECTED"] } } } },
  });
  if (!item) return { message: "We could not find that item in your orders." };
  if (d.type === "EXCHANGE" && !settings.exchangesEnabled) return { message: "Exchanges are not available at the moment." };
  if (d.type === "RETURN" && !settings.refundsEnabled) return { message: "Returns for refund are not available at the moment. Please contact us." };
  if (!["DELIVERED", "RETURN_REQUESTED"].includes(item.order.status) || !item.order.deliveredAt) {
    return { message: "Returns can be requested once your order has been delivered." };
  }
  const deadline = new Date(item.order.deliveredAt.getTime() + settings.returnWindowDays * 86400000);
  if (new Date() > deadline) return { message: `The ${settings.returnWindowDays}-day return window for this order has closed.` };
  const alreadyRequested = item.returnRequests.reduce((n, r) => n + r.quantity, 0);
  if (d.quantity > item.quantity - alreadyRequested) return { message: "You have already requested a return for this quantity." };

  await prisma.returnRequest.create({
    data: {
      orderId: item.orderId,
      orderItemId: item.id,
      userId: user.id,
      type: d.type,
      quantity: d.quantity,
      reason: d.reason,
      exchangeSize: d.exchangeSize,
      exchangeColor: d.exchangeColor,
    },
  });
  if (item.order.status === "DELIVERED") {
    await transitionOrder(item.orderId, "RETURN_REQUESTED", { actor: "customer", actorId: user.id, note: `${d.type === "EXCHANGE" ? "Exchange" : "Return"} requested` });
  }
  revalidatePath(`/account/orders/${item.order.orderNumber}`);
  return { ok: true, message: "Request received. Our team will review it and contact you." };
}

export async function cancelMyOrder(formData: FormData): Promise<void> {
  const user = await requireUser();
  const orderNumber = String(formData.get("orderNumber") ?? "");
  const order = await prisma.order.findFirst({ where: { orderNumber, userId: user.id } });
  if (!order) redirect("/account/orders");
  try {
    await transitionOrder(order.id, "CANCELLED", { actor: "customer", actorId: user.id, note: "Cancelled by customer" });
  } catch (e) {
    if (!(e instanceof TransitionError)) throw e;
  }
  revalidatePath(`/account/orders/${orderNumber}`);
}
