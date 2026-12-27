import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { centsToBirrInput } from "@/lib/format";
import { saveZone } from "../actions/store";
import { ACheck, AField, AInput, Card, Flash, PageHeader, aBtnOutline } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Delivery zones" };

type Z = { id: string; city: string; name: string; feeCents: number; freeThresholdCents: number | null; estimate: string; isActive: boolean; sortOrder: number };

export default async function DeliveryPage({ searchParams }: PageProps<"/admin/delivery">) {
  await requireAdmin();
  const sp = await searchParams;
  const zones = await prisma.deliveryZone.findMany({ orderBy: [{ city: "asc" }, { sortOrder: "asc" }, { name: "asc" }] });
  return (
    <>
      <PageHeader title="Delivery zones" subtitle="Customers choose their area at checkout. The fee is charged unless the bag (after discount) reaches the free-delivery threshold." />
      <Flash sp={sp} />
      <Card>
        <div className="space-y-3">
          {zones.map((z) => (
            <ZoneForm key={z.id} z={z} />
          ))}
        </div>
      </Card>
      <div className="mt-4">
        <Card title="New area">
          <ZoneForm />
        </Card>
      </div>
    </>
  );
}

function ZoneForm({ z }: { z?: Z }) {
  return (
    <form action={saveZone} className="grid items-end gap-3 border-b border-line pb-3 last:border-0 md:grid-cols-8">
      {z && <input type="hidden" name="id" value={z.id} />}
      <AField label="City">
        <AInput name="city" defaultValue={z?.city ?? "Addis Ababa"} required />
      </AField>
      <AField label="Area / sub-city" className="md:col-span-2">
        <AInput name="name" defaultValue={z?.name} required />
      </AField>
      <AField label="Fee (ETB)">
        <AInput name="fee" defaultValue={z ? centsToBirrInput(z.feeCents) : ""} required />
      </AField>
      <AField label="Free from (ETB)">
        <AInput name="freeThreshold" defaultValue={centsToBirrInput(z?.freeThresholdCents)} placeholder="—" />
      </AField>
      <AField label="Estimate" className="md:col-span-2">
        <AInput name="estimate" defaultValue={z?.estimate} placeholder="1–2 working days" required />
      </AField>
      <div className="flex items-center gap-3">
        <input type="hidden" name="sortOrder" value={z?.sortOrder ?? 0} />
        <ACheck name="isActive" label="On" defaultChecked={z?.isActive ?? true} />
        <button className={aBtnOutline}>{z ? "Save" : "Add"}</button>
      </div>
    </form>
  );
}
