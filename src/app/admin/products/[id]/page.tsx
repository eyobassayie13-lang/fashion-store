import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { productFormOptions } from "@/server/admin/options";
import { problemsFor } from "@/server/admin/products";
import { centsToBirrInput, formatDateTime } from "@/lib/format";
import { compareSizes, MEASUREMENT_FIELDS } from "@/lib/sizes";
import {
  addRelation,
  addVariant,
  adjustStock,
  removeRelation,
  saveCollections,
  saveMeasurements,
  setProductStatus,
  updateImage,
  updateProduct,
  updateVariant,
  uploadImages,
} from "../../actions/products";
import { ProductDetailsForm } from "@/components/admin/product-details-form";
import { ACheck, AField, AInput, Card, Flash, PageHeader, Pill, Table, aBtn, aBtnDanger, aBtnOutline, aInput } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const p = await prisma.product.findUnique({
    where: { id },
    include: {
      category: true,
      images: { orderBy: { position: "asc" } },
      variants: { orderBy: [{ color: "asc" }, { sortOrder: "asc" }] },
      measurements: true,
      collections: { select: { collectionId: true } },
      relations: { include: { related: { select: { id: true, name: true, slug: true, status: true } } }, orderBy: { position: "asc" } },
    },
  });
  if (!p) notFound();
  const [opts, problems, collections, movements] = await Promise.all([
    productFormOptions(),
    problemsFor(id),
    prisma.collection.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, isActive: true } }),
    prisma.inventoryMovement.findMany({
      where: { variant: { productId: id } },
      orderBy: { createdAt: "desc" },
      take: 25,
      include: { variant: { select: { size: true, color: true } } },
    }),
  ]);

  const sizes = [...new Set(p.variants.map((v) => v.size))].sort(compareSizes);
  const categoryFields = p.category.measurementFields;
  const fields = MEASUREMENT_FIELDS.filter((m) => categoryFields.length === 0 || categoryFields.includes(m.key));
  const inCollections = new Set(p.collections.map((c) => c.collectionId));
  const related = p.relations.filter((r) => r.kind === "RELATED");
  const outfit = p.relations.filter((r) => r.kind === "OUTFIT");

  return (
    <>
      <PageHeader
        title={p.name}
        back={{ href: "/admin/products", label: "Products" }}
        subtitle={
          <span className="flex items-center gap-2">
            <Pill tone={p.status === "PUBLISHED" ? "green" : p.status === "ARCHIVED" ? "red" : "neutral"}>{p.status.toLowerCase()}</Pill>
            {p.status === "PUBLISHED" && (
              <Link href={`/products/${p.slug}`} className="text-xs underline" target="_blank">
                View in shop ↗
              </Link>
            )}
          </span>
        }
        actions={
          <>
            {p.status !== "PUBLISHED" && (
              <form action={setProductStatus}>
                <input type="hidden" name="id" value={p.id} />
                <button name="status" value="PUBLISHED" className={aBtn} disabled={problems.length > 0}>
                  Publish
                </button>
              </form>
            )}
            {p.status === "PUBLISHED" && (
              <form action={setProductStatus}>
                <input type="hidden" name="id" value={p.id} />
                <button name="status" value="DRAFT" className={aBtnOutline}>
                  Unpublish
                </button>
              </form>
            )}
            {p.status !== "ARCHIVED" && (
              <form action={setProductStatus}>
                <input type="hidden" name="id" value={p.id} />
                <button name="status" value="ARCHIVED" className={aBtnDanger}>
                  Archive
                </button>
              </form>
            )}
          </>
        }
      />
      <Flash sp={sp} />

      {problems.length > 0 && (
        <div className="mb-6 border border-warning/50 bg-warning-soft p-4 text-sm">
          <p className="font-semibold">Before this product can be published:</p>
          <ul className="mt-2 list-disc space-y-0.5 pl-5">
            {problems.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-6 2xl:grid-cols-2">
        <Card title="Details">
          <ProductDetailsForm
            action={updateProduct}
            submitLabel="Save details"
            {...opts}
            values={{
              id: p.id,
              name: p.name,
              slug: p.slug,
              description: p.description,
              gender: p.gender,
              categoryId: p.categoryId,
              price: centsToBirrInput(p.priceCents),
              material: p.material ?? "",
              careInstructions: p.careInstructions ?? "",
              fitDescription: p.fitDescription ?? "",
              isFeatured: p.isFeatured,
              isNewArrival: p.isNewArrival,
              isStatement: p.isStatement,
              seoTitle: p.seoTitle ?? "",
              seoDescription: p.seoDescription ?? "",
              source: p.source,
              supplierId: p.supplierId ?? "",
              agreementId: p.agreementId ?? "",
              unitCost: centsToBirrInput(p.unitCostCents),
              internalNotes: p.internalNotes ?? "",
            }}
          />
        </Card>

        <div className="space-y-6">
          <Card title={`Images (${p.images.length})`}>
            {p.images.length > 0 && (
              <ul className="mb-5 grid grid-cols-3 gap-3 sm:grid-cols-4">
                {p.images.map((img, i) => (
                  <li key={img.id} className="space-y-1.5">
                    <div className="relative aspect-[3/4] bg-stone">
                      <Image src={img.url} alt={img.alt} fill unoptimized className="object-cover" />
                      {i === 0 && <span className="absolute left-1 top-1 bg-ink px-1 text-[0.6rem] text-paper">Main</span>}
                    </div>
                    <form action={updateImage} className="flex gap-1">
                      <input type="hidden" name="imageId" value={img.id} />
                      <input name="alt" defaultValue={img.alt} placeholder="Alt text" aria-label="Alt text" className={`${aInput} h-7 text-xs`} />
                      <button name="op" value="alt" className="text-xs underline">
                        Save
                      </button>
                    </form>
                    <div className="flex justify-between text-xs">
                      {i > 0 ? (
                        <form action={updateImage}>
                          <input type="hidden" name="imageId" value={img.id} />
                          <button name="op" value="first" className="underline">
                            Make main
                          </button>
                        </form>
                      ) : (
                        <span />
                      )}
                      <form action={updateImage}>
                        <input type="hidden" name="imageId" value={img.id} />
                        <button name="op" value="delete" className="text-danger underline">
                          Delete
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <form action={uploadImages} className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="id" value={p.id} />
              <AField label="Upload images" hint="JPEG, PNG, WebP or AVIF, up to 8 MB each. Portrait 3:4 works best.">
                <input type="file" name="images" accept="image/jpeg,image/png,image/webp,image/avif" multiple required className="text-sm" />
              </AField>
              <AField label="Alt text (optional)">
                <AInput name="alt" placeholder="e.g. Model wearing the shirt, front view" />
              </AField>
              <button className={aBtnOutline}>Upload</button>
            </form>
          </Card>

          <Card title="Merchandising">
            <div id="merchandising" className="space-y-6">
              <form action={saveCollections}>
                <input type="hidden" name="id" value={p.id} />
                <p className="mb-2 text-xs font-medium text-ink-soft">Collections</p>
                {collections.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No collections yet. <Link href="/admin/collections" className="underline">Create one</Link>.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-x-5 gap-y-2">
                    {collections.map((c) => (
                      <ACheck key={c.id} name="collectionId" value={c.id} defaultChecked={inCollections.has(c.id)} label={`${c.name}${c.isActive ? "" : " (hidden)"}`} />
                    ))}
                  </div>
                )}
                {collections.length > 0 && <button className={`${aBtnOutline} mt-3`}>Save collections</button>}
              </form>
              <RelationList title="Complete the look (outfit)" hint="Pieces shown with this product; customers add each one separately." items={outfit} productId={p.id} kind="OUTFIT" />
              <RelationList title="Related products" hint="Shown under “You may also like”. Filled from the same category when empty." items={related} productId={p.id} kind="RELATED" />
            </div>
          </Card>
        </div>
      </div>

      <div id="inventory" className="mt-6">
        <Card title="Variants & inventory">
          <Table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Colour</th>
                <th>Size</th>
                <th className="text-right">Stock</th>
                <th className="text-right">Reserved</th>
                <th className="text-right">Available</th>
                <th>Settings</th>
                <th>Adjust stock</th>
              </tr>
            </thead>
            <tbody>
              {p.variants.map((v) => {
                const avail = v.stockQuantity - v.reservedQuantity;
                return (
                  <tr key={v.id} className={v.isActive ? "" : "opacity-60"}>
                    <td className="font-mono text-xs">{v.sku}</td>
                    <td>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="size-3 rounded-full border border-line" style={{ background: v.colorHex ?? "transparent" }} />
                        {v.color}
                      </span>
                    </td>
                    <td>{v.size}</td>
                    <td className="text-right tabular-nums">{v.stockQuantity}</td>
                    <td className="text-right tabular-nums">{v.reservedQuantity}</td>
                    <td className="text-right tabular-nums">
                      <Pill tone={avail <= 0 ? "red" : avail <= v.lowStockThreshold ? "amber" : "green"}>{avail}</Pill>
                    </td>
                    <td>
                      <form action={updateVariant} className="flex items-center gap-1.5">
                        <input type="hidden" name="variantId" value={v.id} />
                        <input name="lowStockThreshold" type="number" min={0} defaultValue={v.lowStockThreshold} title="Low-stock threshold" aria-label="Low-stock threshold" className={`${aInput} h-7 w-14 text-xs`} />
                        <input name="colorHex" defaultValue={v.colorHex ?? ""} placeholder="#hex" aria-label="Swatch colour" className={`${aInput} h-7 w-20 text-xs`} />
                        <label className="flex items-center gap-1 text-xs">
                          <input type="checkbox" name="isActive" defaultChecked={v.isActive} className="accent-ink" /> Active
                        </label>
                        <button className="text-xs underline">Save</button>
                      </form>
                    </td>
                    <td>
                      <form action={adjustStock} className="flex items-center gap-1.5">
                        <input type="hidden" name="variantId" value={v.id} />
                        <select name="mode" aria-label="Adjustment type" className={`${aInput} h-7 w-28 text-xs`}>
                          <option value="restock">Receive +</option>
                          <option value="set">Count = </option>
                          <option value="damage">Damaged −</option>
                        </select>
                        <input name="quantity" type="number" min={0} required aria-label="Quantity" className={`${aInput} h-7 w-16 text-xs`} />
                        <input name="note" placeholder="Note" aria-label="Note" className={`${aInput} h-7 w-28 text-xs`} />
                        <button className="text-xs underline">Apply</button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>

          <form action={addVariant} className="mt-5 flex flex-wrap items-end gap-3 border-t border-line pt-5">
            <input type="hidden" name="id" value={p.id} />
            <AField label="Colour">
              <AInput name="color" required placeholder="e.g. Ivory" className="w-32" />
            </AField>
            <AField label="Swatch">
              <AInput name="colorHex" placeholder="#f4efe6" className="w-24" />
            </AField>
            <AField label="Size">
              <AInput name="size" required placeholder="e.g. M or 32" className="w-24" />
            </AField>
            <AField label="Opening stock">
              <AInput name="stock" type="number" min={0} defaultValue={0} className="w-24" />
            </AField>
            <AField label="Low-stock at">
              <AInput name="lowStockThreshold" type="number" min={0} defaultValue={2} className="w-24" />
            </AField>
            <AField label="SKU (optional)">
              <AInput name="sku" className="w-44" />
            </AField>
            <button className={aBtnOutline}>Add variant</button>
          </form>

          {movements.length > 0 && (
            <details className="mt-6">
              <summary className="text-[0.8125rem] font-medium">Recent stock history ({movements.length})</summary>
              <div className="mt-3">
                <Table>
                  <thead>
                    <tr>
                      <th>When</th>
                      <th>Variant</th>
                      <th>Reason</th>
                      <th className="text-right">Stock Δ</th>
                      <th className="text-right">Reserved Δ</th>
                      <th className="text-right">After (stock / reserved)</th>
                      <th>Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {movements.map((m) => (
                      <tr key={m.id}>
                        <td className="whitespace-nowrap text-xs">{formatDateTime(m.createdAt)}</td>
                        <td className="text-xs">
                          {m.variant.color} · {m.variant.size}
                        </td>
                        <td className="text-xs">{m.reason.toLowerCase()}</td>
                        <td className="text-right tabular-nums">{m.stockDelta > 0 ? `+${m.stockDelta}` : m.stockDelta}</td>
                        <td className="text-right tabular-nums">{m.reservedDelta > 0 ? `+${m.reservedDelta}` : m.reservedDelta}</td>
                        <td className="text-right tabular-nums">
                          {m.stockAfter} / {m.reservedAfter}
                        </td>
                        <td className="text-xs text-muted-foreground">{m.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </details>
          )}
        </Card>
      </div>

      <div id="measurements" className="mt-6">
        <Card title="Garment measurements (cm)">
          <p className="mb-4 text-sm text-muted-foreground">
            Enter only real measurements taken from the garment. Leave a cell empty if it was not measured; the shop shows “not measured yet” rather than a guess.
            {categoryFields.length > 0 && ` Fields shown are those set for the ${p.category.name} category.`}
          </p>
          {sizes.length === 0 ? (
            <p className="text-sm text-muted-foreground">Add variants first.</p>
          ) : (
            <form action={saveMeasurements}>
              <input type="hidden" name="id" value={p.id} />
              <Table>
                <thead>
                  <tr>
                    <th>Size</th>
                    {fields.map((m) => (
                      <th key={m.key}>{m.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sizes.map((size) => {
                    const row = p.measurements.find((m) => m.size === size);
                    return (
                      <tr key={size}>
                        <td className="font-medium">
                          {size}
                          <input type="hidden" name="size" value={size} />
                        </td>
                        {fields.map((m) => (
                          <td key={m.key}>
                            <input
                              name={`${size}:${m.key}`}
                              inputMode="decimal"
                              defaultValue={row?.[m.column] ?? ""}
                              aria-label={`${m.label} for size ${size}`}
                              className={`${aInput} h-8 w-20`}
                            />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
              <button className={`${aBtnOutline} mt-4`}>Save measurements</button>
            </form>
          )}
        </Card>
      </div>
    </>
  );
}

function RelationList({
  title,
  hint,
  items,
  productId,
  kind,
}: {
  title: string;
  hint: string;
  items: { id: string; related: { id: string; name: string; slug: string; status: string } }[];
  productId: string;
  kind: "OUTFIT" | "RELATED";
}) {
  return (
    <div>
      <p className="text-xs font-medium text-ink-soft">{title}</p>
      <p className="mb-2 text-[0.7rem] text-muted-foreground">{hint}</p>
      {items.length > 0 && (
        <ul className="mb-3 divide-y divide-line border border-line">
          {items.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <Link href={`/admin/products/${r.related.id}`} className="hover:underline">
                {r.related.name}
              </Link>
              <span className="flex items-center gap-3">
                {r.related.status !== "PUBLISHED" && <Pill tone="amber">{r.related.status.toLowerCase()}</Pill>}
                <form action={removeRelation}>
                  <input type="hidden" name="relationId" value={r.id} />
                  <button className="text-xs text-danger underline">Remove</button>
                </form>
              </span>
            </li>
          ))}
        </ul>
      )}
      <form action={addRelation} className="flex gap-2">
        <input type="hidden" name="id" value={productId} />
        <input type="hidden" name="kind" value={kind} />
        <AInput name="related" placeholder="Product slug, e.g. linen-shirt-ivory" aria-label={`Add to ${title}`} />
        <button className={aBtnOutline}>Add</button>
      </form>
    </div>
  );
}

