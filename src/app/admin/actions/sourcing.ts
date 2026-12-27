"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { back, f } from "@/server/admin/form";
import { normalizePhone } from "@/lib/phone";
import type { AgreementStatus, AgreementType, SupplierType } from "@/generated/prisma/client";

const SUPPLIER_TYPES: SupplierType[] = ["LOCAL", "INTERNATIONAL", "INTERNAL"];
const AGREEMENT_TYPES: AgreementType[] = ["CONSIGNMENT", "COMMISSION", "WHOLESALE"];
const AGREEMENT_STATUSES: AgreementStatus[] = ["DRAFT", "ACTIVE", "ENDED"];

/** Partner products whose sourcing just became invalid are taken off the shop. */
async function unpublishInvalidPartnerProducts(where: { supplierId?: string; agreementId?: string }) {
  const now = new Date();
  const res = await prisma.product.updateMany({
    where: {
      status: "PUBLISHED",
      source: "PARTNER",
      ...where,
      OR: [
        { supplier: { isActive: false } },
        { agreement: { status: { not: "ACTIVE" } } },
        { agreement: { effectiveFrom: { gt: now } } },
        { agreement: { effectiveTo: { lt: now } } },
      ],
    },
    data: { status: "DRAFT" },
  });
  if (res.count) revalidatePath("/", "layout");
  return res.count;
}

export async function saveSupplier(fd: FormData) {
  await requireAdmin();
  const id = f.str(fd, "id");
  const name = f.str(fd, "name", 120);
  const type = f.str(fd, "type") as SupplierType;
  const errorUrl = id ? `/admin/suppliers/${id}` : "/admin/suppliers";
  if (name.length < 2) back(errorUrl, "error", "Enter the supplier name.");
  if (!SUPPLIER_TYPES.includes(type)) back(errorUrl, "error", "Choose a supplier type.");
  const rawPhone = f.opt(fd, "phone", 30);
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  if (rawPhone && !phone) back(errorUrl, "error", "Enter a valid phone number.");
  const data = {
    name,
    type,
    contactName: f.opt(fd, "contactName", 120),
    phone,
    email: f.opt(fd, "email", 200)?.toLowerCase() ?? null,
    address: f.opt(fd, "address", 300),
    city: f.opt(fd, "city", 80),
    tinNumber: f.opt(fd, "tinNumber", 40),
    settlementDetails: f.opt(fd, "settlementDetails", 500),
    notes: f.opt(fd, "notes", 2000),
    isActive: id ? f.bool(fd, "isActive") : true,
  };
  if (id) {
    await prisma.supplier.update({ where: { id }, data });
    const n = await unpublishInvalidPartnerProducts({ supplierId: id });
    back(`/admin/suppliers/${id}`, "ok", `Supplier saved.${n ? ` ${n} product(s) were unpublished because the supplier is inactive.` : ""}`);
  }
  const s = await prisma.supplier.create({ data });
  redirect(`/admin/suppliers/${s.id}?ok=${encodeURIComponent("Supplier created. Add an agreement next.")}`);
}

export async function saveAgreement(fd: FormData) {
  await requireAdmin();
  const supplierId = f.str(fd, "supplierId");
  const id = f.str(fd, "id");
  const url = `/admin/suppliers/${supplierId}`;
  const type = f.str(fd, "type") as AgreementType;
  const status = f.str(fd, "status") as AgreementStatus;
  const name = f.str(fd, "name", 120) || `${type.toLowerCase()} agreement`;
  const commissionBps = f.percentToBps(fd, "commissionPercent");
  const effectiveFrom = f.date(fd, "effectiveFrom");
  const effectiveTo = f.date(fd, "effectiveTo");
  if (!AGREEMENT_TYPES.includes(type)) back(url, "error", "Choose an agreement type.");
  if (!AGREEMENT_STATUSES.includes(status)) back(url, "error", "Choose a status.");
  if (!effectiveFrom) back(url, "error", "Enter the date the agreement starts.");
  if (effectiveTo && effectiveTo <= effectiveFrom) back(url, "error", "The end date must be after the start date.");
  if (type !== "WHOLESALE" && (commissionBps == null || commissionBps <= 0 || commissionBps >= 10000)) {
    back(url, "error", "Consignment and commission agreements need a commission between 0 and 100%.");
  }
  const supplier = await prisma.supplier.findUnique({ where: { id: supplierId }, select: { id: true } });
  if (!supplier) back("/admin/suppliers", "error", "Supplier not found.");

  const data = {
    name,
    type,
    status,
    commissionBps: type === "WHOLESALE" ? null : commissionBps,
    settlementRule: f.opt(fd, "settlementRule", 300),
    effectiveFrom,
    effectiveTo,
    notes: f.opt(fd, "notes", 1000),
  };
  if (id) {
    // Past order lines keep the terms frozen at the time of sale; changes affect future orders only.
    await prisma.supplierAgreement.update({ where: { id, supplierId }, data });
    const n = await unpublishInvalidPartnerProducts({ agreementId: id });
    back(url, "ok", `Agreement saved. Future orders use the new terms.${n ? ` ${n} product(s) were unpublished because the agreement is no longer in effect.` : ""}`);
  }
  await prisma.supplierAgreement.create({ data: { ...data, supplierId } });
  revalidatePath(url);
  back(url, "ok", "Agreement added.");
}
