import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { MEASUREMENT_FIELDS } from "@/lib/sizes";
import { deleteCategory, saveCategory } from "../actions/catalog";
import { AField, AInput, Card, Flash, PageHeader, aBtnOutline } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage({ searchParams }: PageProps<"/admin/categories">) {
  await requireAdmin();
  const sp = await searchParams;
  const categories = await prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { _count: { select: { products: true } } } });
  return (
    <>
      <PageHeader title="Categories" subtitle="Each category chooses which garment measurements its products show (e.g. trousers: waist, hip, inseam)." />
      <Flash sp={sp} />
      <div className="space-y-4">
        {categories.map((c) => (
          <Card key={c.id}>
            <CategoryForm c={c} />
            <form action={deleteCategory} className="mt-3 text-right">
              <input type="hidden" name="id" value={c.id} />
              <span className="mr-3 text-xs text-muted-foreground">{c._count.products} product(s)</span>
              <button className="text-xs text-danger underline" disabled={c._count.products > 0}>
                Delete
              </button>
            </form>
          </Card>
        ))}
        <Card title="New category">
          <CategoryForm />
        </Card>
      </div>
    </>
  );
}

function CategoryForm({ c }: { c?: { id: string; name: string; slug: string; description: string | null; sortOrder: number; measurementFields: string[] } }) {
  return (
    <form action={saveCategory} className="grid gap-3 md:grid-cols-6">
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
      <AField label="Description (shown on the category page)" className="md:col-span-6">
        <AInput name="description" defaultValue={c?.description ?? ""} />
      </AField>
      <fieldset className="md:col-span-6">
        <legend className="mb-1 text-xs font-medium text-ink-soft">Measurements for this category</legend>
        <div className="flex flex-wrap gap-4">
          {MEASUREMENT_FIELDS.map((m) => (
            <label key={m.key} className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" name="measurementFields" value={m.key} defaultChecked={c?.measurementFields.includes(m.key)} className="accent-ink" /> {m.label}
            </label>
          ))}
        </div>
      </fieldset>
    </form>
  );
}
