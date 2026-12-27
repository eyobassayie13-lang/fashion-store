import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { dateInput } from "@/server/admin/form";
import { saleOrderWhere } from "@/server/admin/reports";
import { formatDate, formatETB } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { saveAgreement, saveSupplier } from "../../actions/sourcing";
import { ACheck, AField, AInput, ASelect, ATextarea, Card, Flash, PageHeader, Pill, Stat, aBtn, aBtnOutline } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Supplier" };

type A = { id: string; name: string; type: string; status: string; commissionBps: number | null; settlementRule: string | null; effectiveFrom: Date; effectiveTo: Date | null; notes: string | null };

export default async function SupplierPage({ params, searchParams }: PageProps<"/admin/suppliers/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const s = await prisma.supplier.findUnique({
    where: { id },
    include: {
      agreements: { orderBy: { effectiveFrom: "desc" } },
      products: { select: { id: true, name: true, status: true, agreementId: true }, orderBy: { name: "asc" } },
    },
  });
  if (!s) notFound();
  const sales = await prisma.orderItem.aggregate({
    where: { supplierId: id, order: saleOrderWhere() },
    _sum: { lineTotalCents: true, supplierPayoutCents: true, businessRevenueCents: true, quantity: true },
  });
  const delivered = await prisma.orderItem.aggregate({
    where: { supplierId: id, order: saleOrderWhere({ status: "DELIVERED" }) },
    _sum: { supplierPayoutCents: true },
  });

  return (
    <>
      <PageHeader title={s.name} back={{ href: "/admin/suppliers", label: "Suppliers" }} subtitle={<Pill tone={s.isActive ? "green" : "neutral"}>{s.isActive ? "active" : "inactive"}</Pill>} />
      <Flash sp={sp} />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Units sold" value={sales._sum.quantity ?? 0} />
        <Stat label="Sales" value={formatETB(sales._sum.lineTotalCents ?? 0)} />
        <Stat label="Payout owed (all confirmed)" value={formatETB(sales._sum.supplierPayoutCents ?? 0)} hint={`Of which delivered: ${formatETB(delivered._sum.supplierPayoutCents ?? 0)}`} />
        <Stat label="Our revenue" value={formatETB(sales._sum.businessRevenueCents ?? 0)} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Supplier details">
          <form action={saveSupplier} className="grid gap-3 md:grid-cols-2">
            <input type="hidden" name="id" value={s.id} />
            <AField label="Name">
              <AInput name="name" defaultValue={s.name} required />
            </AField>
            <AField label="Type">
              <ASelect name="type" defaultValue={s.type}>
                <option value="LOCAL">Local partner</option>
                <option value="INTERNATIONAL">International</option>
                <option value="INTERNAL">Internal (own label)</option>
              </ASelect>
            </AField>
            <AField label="Contact person">
              <AInput name="contactName" defaultValue={s.contactName ?? ""} />
            </AField>
            <AField label="Phone">
              <AInput name="phone" defaultValue={s.phone ? formatPhone(s.phone) : ""} />
            </AField>
            <AField label="Email">
              <AInput name="email" type="email" defaultValue={s.email ?? ""} />
            </AField>
            <AField label="TIN">
              <AInput name="tinNumber" defaultValue={s.tinNumber ?? ""} />
            </AField>
            <AField label="Address">
              <AInput name="address" defaultValue={s.address ?? ""} />
            </AField>
            <AField label="City">
              <AInput name="city" defaultValue={s.city ?? ""} />
            </AField>
            <AField label="Settlement account" hint="Bank or telebirr details for payouts." className="md:col-span-2">
              <AInput name="settlementDetails" defaultValue={s.settlementDetails ?? ""} />
            </AField>
            <AField label="Notes" className="md:col-span-2">
              <ATextarea name="notes" rows={2} defaultValue={s.notes ?? ""} />
            </AField>
            <div className="flex items-center gap-4 md:col-span-2">
              <ACheck name="isActive" label="Active (inactive suppliers’ products are unpublished)" defaultChecked={s.isActive} />
            </div>
            <div>
              <button className={aBtn}>Save supplier</button>
            </div>
          </form>
        </Card>

        <div className="space-y-6">
          <Card title="Agreements">
            <div className="space-y-5">
              {s.agreements.map((a) => (
                <div key={a.id} className="border-b border-line pb-5 last:border-0">
                  <p className="mb-2 text-xs text-muted-foreground">
                    {s.products.filter((p) => p.agreementId === a.id).length} product(s) · from {formatDate(a.effectiveFrom)}
                    {a.effectiveTo && ` to ${formatDate(a.effectiveTo)}`}
                  </p>
                  <AgreementForm supplierId={s.id} a={a} />
                </div>
              ))}
              {s.agreements.length === 0 && <p className="text-sm text-muted-foreground">No agreements yet. Partner products need one before they can be published.</p>}
            </div>
          </Card>
          <Card title="New agreement">
            <AgreementForm supplierId={s.id} />
          </Card>
          <Card title={`Products (${s.products.length})`}>
            <ul className="space-y-1 text-sm">
              {s.products.map((p) => (
                <li key={p.id} className="flex justify-between">
                  <Link href={`/admin/products/${p.id}`} className="hover:underline">
                    {p.name}
                  </Link>
                  <span className="text-xs text-muted-foreground">{p.status.toLowerCase()}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}

function AgreementForm({ supplierId, a }: { supplierId: string; a?: A }) {
  return (
    <form action={saveAgreement} className="grid gap-3 md:grid-cols-4">
      <input type="hidden" name="supplierId" value={supplierId} />
      {a && <input type="hidden" name="id" value={a.id} />}
      <AField label="Name" className="md:col-span-2">
        <AInput name="name" defaultValue={a?.name} placeholder="e.g. 2027 consignment terms" />
      </AField>
      <AField label="Type">
        <ASelect name="type" defaultValue={a?.type ?? "CONSIGNMENT"}>
          <option value="CONSIGNMENT">Consignment</option>
          <option value="COMMISSION">Commission</option>
          <option value="WHOLESALE">Wholesale (we buy stock)</option>
        </ASelect>
      </AField>
      <AField label="Status">
        <ASelect name="status" defaultValue={a?.status ?? "ACTIVE"}>
          <option value="DRAFT">Draft</option>
          <option value="ACTIVE">Active</option>
          <option value="ENDED">Ended</option>
        </ASelect>
      </AField>
      <AField label="Commission %" hint="Our share. Not used for wholesale.">
        <AInput name="commissionPercent" inputMode="decimal" defaultValue={a?.commissionBps != null ? String(a.commissionBps / 100) : ""} />
      </AField>
      <AField label="Effective from">
        <AInput name="effectiveFrom" type="date" defaultValue={dateInput(a?.effectiveFrom ?? new Date())} required />
      </AField>
      <AField label="Effective to">
        <AInput name="effectiveTo" type="date" defaultValue={dateInput(a?.effectiveTo)} />
      </AField>
      <AField label="Settlement rule">
        <AInput name="settlementRule" defaultValue={a?.settlementRule ?? ""} placeholder="e.g. Weekly, delivered orders" />
      </AField>
      <AField label="Notes" className="md:col-span-3">
        <AInput name="notes" defaultValue={a?.notes ?? ""} />
      </AField>
      <div className="flex items-end">
        <button className={aBtnOutline}>{a ? "Save" : "Add agreement"}</button>
      </div>
    </form>
  );
}
