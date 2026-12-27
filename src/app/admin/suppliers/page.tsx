import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { saveSupplier } from "../actions/sourcing";
import { AField, AInput, ASelect, Card, Flash, PageHeader, Pill, Table, aBtnOutline } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Suppliers" };

export default async function SuppliersPage({ searchParams }: PageProps<"/admin/suppliers">) {
  await requireAdmin();
  const sp = await searchParams;
  const suppliers = await prisma.supplier.findMany({
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    include: { _count: { select: { products: true } }, agreements: { where: { status: "ACTIVE" }, select: { type: true } } },
  });
  return (
    <>
      <PageHeader title="Suppliers & agreements" subtitle="Internal only. Customers never see where a product comes from." />
      <Flash sp={sp} />
      <Table>
        <thead>
          <tr>
            <th>Supplier</th>
            <th>Type</th>
            <th>Active agreements</th>
            <th className="text-right">Products</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {suppliers.map((s) => (
            <tr key={s.id}>
              <td>
                <Link href={`/admin/suppliers/${s.id}`} className="font-medium hover:underline">
                  {s.name}
                </Link>
                {s.contactName && <span className="block text-xs text-muted-foreground">{s.contactName}</span>}
              </td>
              <td className="text-xs">{s.type.toLowerCase()}</td>
              <td className="text-xs">{s.agreements.map((a) => a.type.toLowerCase()).join(", ") || <span className="text-danger">none</span>}</td>
              <td className="text-right tabular-nums">{s._count.products}</td>
              <td>
                <Pill tone={s.isActive ? "green" : "neutral"}>{s.isActive ? "active" : "inactive"}</Pill>
              </td>
            </tr>
          ))}
          {suppliers.length === 0 && (
            <tr>
              <td colSpan={5} className="py-8 text-center text-muted-foreground">
                No suppliers yet.
              </td>
            </tr>
          )}
        </tbody>
      </Table>
      <div className="mt-6">
        <Card title="Add supplier">
          <form action={saveSupplier} className="grid gap-3 md:grid-cols-4">
            <AField label="Name" className="md:col-span-2">
              <AInput name="name" required />
            </AField>
            <AField label="Type">
              <ASelect name="type" defaultValue="LOCAL">
                <option value="LOCAL">Local partner</option>
                <option value="INTERNATIONAL">International</option>
                <option value="INTERNAL">Internal (own label)</option>
              </ASelect>
            </AField>
            <AField label="Contact person">
              <AInput name="contactName" />
            </AField>
            <AField label="Phone">
              <AInput name="phone" type="tel" />
            </AField>
            <AField label="City">
              <AInput name="city" defaultValue="Addis Ababa" />
            </AField>
            <div className="flex items-end">
              <button className={aBtnOutline}>Add supplier</button>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
