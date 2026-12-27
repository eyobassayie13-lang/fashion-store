import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { dateInput } from "@/server/admin/form";
import { centsToBirrInput, formatETB } from "@/lib/format";
import { saveDiscount } from "../actions/store";
import { ACheck, AField, AInput, ASelect, Card, Flash, PageHeader, Pill, aBtnOutline } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Discount codes" };

type D = { id: string; code: string; description: string | null; type: string; value: number; minSubtotalCents: number; maxUses: number | null; usedCount: number; startsAt: Date | null; endsAt: Date | null; isActive: boolean };

export default async function DiscountsPage({ searchParams }: PageProps<"/admin/discounts">) {
  await requireAdmin();
  const sp = await searchParams;
  const codes = await prisma.discountCode.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <>
      <PageHeader title="Discount codes" subtitle="Customers enter codes in the bag. Discounts apply to merchandise only and are absorbed by the business, never deducted from partner payouts." />
      <Flash sp={sp} />
      <div className="space-y-4">
        {codes.map((d) => (
          <Card key={d.id}>
            <p className="mb-3 flex items-center gap-2 text-sm">
              <span className="font-mono font-semibold">{d.code}</span>
              <Pill tone={d.isActive ? "green" : "neutral"}>{d.isActive ? "active" : "off"}</Pill>
              <span className="text-xs text-muted-foreground">
                {d.type === "PERCENT" ? `${d.value}% off` : `${formatETB(d.value)} off`} · used {d.usedCount}
                {d.maxUses != null && ` of ${d.maxUses}`}
              </span>
            </p>
            <DiscountForm d={d} />
          </Card>
        ))}
        <Card title="New code">
          <DiscountForm />
        </Card>
      </div>
    </>
  );
}

function DiscountForm({ d }: { d?: D }) {
  return (
    <form action={saveDiscount} className="grid gap-3 md:grid-cols-8">
      {d && <input type="hidden" name="id" value={d.id} />}
      <AField label="Code" className="md:col-span-2">
        <AInput name="code" defaultValue={d?.code} required className="uppercase" />
      </AField>
      <AField label="Type">
        <ASelect name="type" defaultValue={d?.type ?? "PERCENT"}>
          <option value="PERCENT">Percent</option>
          <option value="FIXED">Fixed ETB</option>
        </ASelect>
      </AField>
      <AField label="Value" hint="% or birr">
        <AInput name="value" defaultValue={d ? (d.type === "PERCENT" ? String(d.value) : centsToBirrInput(d.value)) : ""} required />
      </AField>
      <AField label="Min. bag (ETB)">
        <AInput name="minSubtotal" defaultValue={d ? centsToBirrInput(d.minSubtotalCents) : ""} />
      </AField>
      <AField label="Max uses">
        <AInput name="maxUses" type="number" min={1} defaultValue={d?.maxUses ?? ""} />
      </AField>
      <AField label="Starts">
        <AInput name="startsAt" type="date" defaultValue={dateInput(d?.startsAt)} />
      </AField>
      <AField label="Ends">
        <AInput name="endsAt" type="date" defaultValue={dateInput(d?.endsAt)} />
      </AField>
      <AField label="Internal description" className="md:col-span-5">
        <AInput name="description" defaultValue={d?.description ?? ""} />
      </AField>
      <div className="flex items-end gap-4 md:col-span-3">
        <ACheck name="isActive" label="Active" defaultChecked={d?.isActive ?? true} />
        <button className={aBtnOutline}>{d ? "Save" : "Create"}</button>
      </div>
    </form>
  );
}
