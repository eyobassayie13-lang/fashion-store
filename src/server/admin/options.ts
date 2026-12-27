import "server-only";
import { prisma } from "@/lib/db";
import { bpsToPercent } from "@/server/accounting";
import { formatDate } from "@/lib/format";

/** Select options shared by the product forms. */
export async function productFormOptions() {
  const [categories, suppliers, agreements] = await Promise.all([
    prisma.category.findMany({ select: { id: true, name: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    prisma.supplier.findMany({ select: { id: true, name: true, type: true, isActive: true }, orderBy: { name: "asc" } }),
    prisma.supplierAgreement.findMany({ orderBy: { effectiveFrom: "desc" } }),
  ]);
  return {
    categories,
    suppliers,
    agreements: agreements.map((a) => ({
      id: a.id,
      supplierId: a.supplierId,
      label: `${a.name} · ${a.type.toLowerCase()}${a.type !== "WHOLESALE" ? ` ${bpsToPercent(a.commissionBps)}` : ""} · ${a.status.toLowerCase()} from ${formatDate(a.effectiveFrom)}`,
    })),
  };
}
