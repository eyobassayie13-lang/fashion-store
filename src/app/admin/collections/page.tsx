import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { deleteCollection, saveCollection } from "../actions/catalog";
import { ACheck, AField, AInput, Card, Flash, PageHeader, aBtnOutline } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Collections" };

type C = { id: string; name: string; slug: string; description: string | null; imageUrl: string | null; isFeatured: boolean; isActive: boolean; sortOrder: number };

export default async function CollectionsPage({ searchParams }: PageProps<"/admin/collections">) {
  await requireAdmin();
  const sp = await searchParams;
  const collections = await prisma.collection.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { _count: { select: { products: true } } } });
  return (
    <>
      <PageHeader title="Collections" subtitle="Curated edits. Add products to a collection from the product editor. Featured collections appear on the homepage." />
      <Flash sp={sp} />
      <div className="space-y-4">
        {collections.map((c) => (
          <Card key={c.id}>
            <div className="flex gap-4">
              <div className="relative hidden h-28 w-22 shrink-0 bg-stone sm:block">{c.imageUrl && <Image src={c.imageUrl} alt="" fill unoptimized className="object-cover" />}</div>
              <div className="flex-1">
                <CollectionForm c={c} />
                <div className="mt-3 flex justify-between text-xs">
                  <Link href={`/collections/${c.slug}`} className="underline" target="_blank">
                    {c._count.products} product(s) · view ↗
                  </Link>
                  <form action={deleteCollection}>
                    <input type="hidden" name="id" value={c.id} />
                    <button className="text-danger underline">Delete</button>
                  </form>
                </div>
              </div>
            </div>
          </Card>
        ))}
        <Card title="New collection">
          <CollectionForm />
        </Card>
      </div>
    </>
  );
}

function CollectionForm({ c }: { c?: C }) {
  return (
    <form action={saveCollection} className="grid gap-3 md:grid-cols-6">
      {c && <input type="hidden" name="id" value={c.id} />}
      <AField label="Name" className="md:col-span-2">
        <AInput name="name" defaultValue={c?.name} required />
      </AField>
      <AField label="Slug" className="md:col-span-2">
        <AInput name="slug" defaultValue={c?.slug} />
      </AField>
      <AField label="Order">
        <AInput name="sortOrder" type="number" defaultValue={c?.sortOrder ?? 0} />
      </AField>
      <div className="flex items-end">
        <button className={aBtnOutline}>{c ? "Save" : "Add"}</button>
      </div>
      <AField label="Description" className="md:col-span-4">
        <AInput name="description" defaultValue={c?.description ?? ""} />
      </AField>
      <AField label={c?.imageUrl ? "Replace image" : "Cover image"} className="md:col-span-2">
        <input type="file" name="image" accept="image/jpeg,image/png,image/webp" className="text-sm" />
      </AField>
      <div className="flex gap-5 md:col-span-6">
        <ACheck name="isActive" label="Visible in shop" defaultChecked={c?.isActive ?? true} />
        <ACheck name="isFeatured" label="Feature on homepage" defaultChecked={c?.isFeatured} />
      </div>
    </form>
  );
}
