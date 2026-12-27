"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { back, f, isUniqueViolation } from "@/server/admin/form";
import { normalizePhone } from "@/lib/phone";

// ── Discount codes ─────────────────────────────────────────────────────────

export async function saveDiscount(fd: FormData) {
  await requireAdmin();
  const id = f.str(fd, "id");
  const url = "/admin/discounts";
  const code = f.str(fd, "code", 30).toUpperCase().replace(/\s+/g, "");
  const type = f.str(fd, "type") === "FIXED" ? "FIXED" : "PERCENT";
  if (!/^[A-Z0-9-]{3,30}$/.test(code)) back(url, "error", "Codes use 3–30 letters, numbers or dashes.");
  const value = type === "PERCENT" ? f.int(fd, "value") : f.birr(fd, "value");
  if (value == null || value <= 0 || (type === "PERCENT" && value > 90)) back(url, "error", type === "PERCENT" ? "Percent must be between 1 and 90." : "Enter a fixed amount in birr.");
  const startsAt = f.date(fd, "startsAt");
  const endsAt = f.date(fd, "endsAt");
  if (startsAt && endsAt && endsAt <= startsAt) back(url, "error", "The end date must be after the start date.");
  const maxUses = f.int(fd, "maxUses");
  if (maxUses != null && maxUses < 1) back(url, "error", "Maximum uses must be at least 1, or empty for unlimited.");
  const data = {
    code,
    type: type as "PERCENT" | "FIXED",
    value,
    description: f.opt(fd, "description", 200),
    minSubtotalCents: f.birr(fd, "minSubtotal") ?? 0,
    maxUses,
    startsAt,
    endsAt,
    isActive: f.bool(fd, "isActive"),
  };
  try {
    if (id) {
      const current = await prisma.discountCode.findUnique({ where: { id }, select: { usedCount: true } });
      if (current && maxUses != null && maxUses < current.usedCount) back(url, "error", `This code has already been used ${current.usedCount} times.`);
      await prisma.discountCode.update({ where: { id }, data });
    } else await prisma.discountCode.create({ data });
  } catch (e) {
    if (isUniqueViolation(e)) back(url, "error", "That code already exists.");
    throw e;
  }
  back(url, "ok", `Code ${code} saved.`);
}

// ── Delivery zones ────────────────────────────────────────────────────────

export async function saveZone(fd: FormData) {
  await requireAdmin();
  const id = f.str(fd, "id");
  const url = "/admin/delivery";
  const name = f.str(fd, "name", 80);
  const city = f.str(fd, "city", 80) || "Addis Ababa";
  const feeCents = f.birr(fd, "fee");
  const estimate = f.str(fd, "estimate", 80);
  if (name.length < 2) back(url, "error", "Enter the area name.");
  if (feeCents == null || feeCents < 0) back(url, "error", "Enter the delivery fee in birr (0 for free).");
  if (!estimate) back(url, "error", "Enter a delivery estimate, e.g. “1–2 working days”.");
  const data = {
    name,
    city,
    feeCents,
    freeThresholdCents: f.birr(fd, "freeThreshold"),
    estimate,
    sortOrder: f.int(fd, "sortOrder") ?? 0,
    isActive: f.bool(fd, "isActive"),
  };
  try {
    if (id) await prisma.deliveryZone.update({ where: { id }, data });
    else await prisma.deliveryZone.create({ data });
  } catch (e) {
    if (isUniqueViolation(e)) back(url, "error", "That area already exists for this city.");
    throw e;
  }
  revalidatePath("/", "layout");
  back(url, "ok", `${name} saved.`);
}

// ── Content pages ─────────────────────────────────────────────────────────

export async function savePage(fd: FormData) {
  await requireAdmin();
  const slug = f.str(fd, "slug", 60);
  const title = f.str(fd, "title", 120);
  const body = f.str(fd, "body", 50_000);
  const url = `/admin/pages/${slug}`;
  if (!/^[a-z0-9-]+$/.test(slug)) back("/admin/pages", "error", "Invalid page.");
  if (title.length < 2) back(url, "error", "Enter a title.");
  await prisma.contentPage.upsert({ where: { slug }, create: { slug, title, body }, update: { title, body } });
  revalidatePath(`/pages/${slug}`);
  back(url, "ok", "Page saved.");
}

// ── Settings ─────────────────────────────────────────────────────────────

export async function saveSettings(fd: FormData) {
  await requireAdmin();
  const url = "/admin/settings";
  const returnWindowDays = f.int(fd, "returnWindowDays");
  const timeout = f.int(fd, "unpaidOrderTimeoutMinutes");
  if (returnWindowDays == null || returnWindowDays < 0 || returnWindowDays > 90) back(url, "error", "Return window must be 0–90 days.");
  if (timeout == null || timeout < 10 || timeout > 10080) back(url, "error", "Unpaid order timeout must be between 10 minutes and 7 days.");
  const rawPhone = f.opt(fd, "supportPhone", 30);
  const supportPhone = rawPhone ? normalizePhone(rawPhone) : null;
  if (rawPhone && !supportPhone) back(url, "error", "Enter a valid support phone number.");
  const data = {
    cashOnDeliveryEnabled: f.bool(fd, "cashOnDeliveryEnabled"),
    onlinePaymentEnabled: f.bool(fd, "onlinePaymentEnabled"),
    exchangesEnabled: f.bool(fd, "exchangesEnabled"),
    refundsEnabled: f.bool(fd, "refundsEnabled"),
    returnWindowDays,
    unpaidOrderTimeoutMinutes: timeout,
    supportPhone,
    supportEmail: f.opt(fd, "supportEmail", 200),
  };
  await prisma.storeSettings.upsert({ where: { id: "store" }, create: { id: "store", ...data }, update: data });
  revalidatePath("/", "layout");
  back(url, "ok", "Settings saved.");
}

// ── Reviews ───────────────────────────────────────────────────────────────

export async function moderateReview(fd: FormData) {
  await requireAdmin();
  const id = f.str(fd, "id");
  const decision = f.str(fd, "decision");
  if (decision !== "APPROVED" && decision !== "REJECTED") back("/admin/reviews", "error", "Unknown decision.");
  const review = await prisma.review.update({ where: { id }, data: { status: decision, moderatedAt: new Date() }, include: { product: { select: { slug: true } } } });
  revalidatePath(`/products/${review.product.slug}`);
  back("/admin/reviews", "ok", decision === "APPROVED" ? "Review published." : "Review rejected.");
}
