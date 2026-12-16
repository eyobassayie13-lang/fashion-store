"use client";

import { useState } from "react";
import { AField, AInput, ASelect, ATextarea, ACheck, aBtn } from "./ui";

export type ProductFormValues = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  gender: string;
  categoryId: string;
  price: string;
  material: string;
  careInstructions: string;
  fitDescription: string;
  isFeatured: boolean;
  isNewArrival: boolean;
  isStatement: boolean;
  seoTitle: string;
  seoDescription: string;
  source: string;
  supplierId: string;
  agreementId: string;
  unitCost: string;
  internalNotes: string;
};

export function ProductDetailsForm({
  action,
  values,
  categories,
  suppliers,
  agreements,
  submitLabel,
}: {
  action: (fd: FormData) => Promise<void>;
  values: ProductFormValues;
  categories: { id: string; name: string }[];
  suppliers: { id: string; name: string; type: string; isActive: boolean }[];
  agreements: { id: string; supplierId: string; label: string }[];
  submitLabel: string;
}) {
  const [source, setSource] = useState(values.source || "OWN_LABEL");
  const [supplierId, setSupplierId] = useState(values.supplierId);
  const supplierAgreements = agreements.filter((a) => a.supplierId === supplierId);

  return (
    <form action={action} className="space-y-6">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <section className="grid gap-4 md:grid-cols-2">
        <AField label="Name" className="md:col-span-2">
          <AInput name="name" defaultValue={values.name} required maxLength={160} />
        </AField>
        <AField label="URL slug" hint="Leave empty to generate from the name.">
          <AInput name="slug" defaultValue={values.slug} maxLength={160} />
        </AField>
        <AField label="Price (ETB)" hint="Customer price including VAT where applicable.">
          <AInput name="price" inputMode="decimal" defaultValue={values.price} required />
        </AField>
        <AField label="For">
          <ASelect name="gender" defaultValue={values.gender || "WOMEN"}>
            <option value="WOMEN">Women</option>
            <option value="MEN">Men</option>
            <option value="UNISEX">Unisex</option>
          </ASelect>
        </AField>
        <AField label="Category">
          <ASelect name="categoryId" defaultValue={values.categoryId} required>
            <option value="">Choose…</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </ASelect>
        </AField>
        <AField label="Description" className="md:col-span-2" hint="At least 20 characters to publish.">
          <ATextarea name="description" rows={5} defaultValue={values.description} maxLength={5000} />
        </AField>
        <AField label="Material composition" hint="e.g. 100% linen">
          <AInput name="material" defaultValue={values.material} maxLength={300} />
        </AField>
        <AField label="Fit" hint="e.g. Relaxed fit. The model is 182 cm and wears M.">
          <AInput name="fitDescription" defaultValue={values.fitDescription} maxLength={500} />
        </AField>
        <AField label="Care instructions" className="md:col-span-2">
          <ATextarea name="careInstructions" rows={2} defaultValue={values.careInstructions} maxLength={1000} />
        </AField>
      </section>

      <section className="flex flex-wrap gap-6 border-t border-line pt-5">
        <ACheck name="isNewArrival" label="New arrival" defaultChecked={values.isNewArrival} />
        <ACheck name="isFeatured" label="Featured" defaultChecked={values.isFeatured} />
        <ACheck name="isStatement" label="Statement piece" defaultChecked={values.isStatement} />
      </section>

      <section className="grid gap-4 border-t border-line pt-5 md:grid-cols-2">
        <AField label="SEO title" hint="Optional, up to 70 characters.">
          <AInput name="seoTitle" defaultValue={values.seoTitle} maxLength={70} />
        </AField>
        <AField label="SEO description" hint="Optional, up to 170 characters.">
          <AInput name="seoDescription" defaultValue={values.seoDescription} maxLength={170} />
        </AField>
      </section>

      <section className="space-y-4 border border-dashed border-warning/60 bg-warning-soft/40 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-warning">Internal sourcing: never shown to customers</p>
        <div className="grid gap-4 md:grid-cols-2">
          <AField label="Source">
            <ASelect name="source" value={source} onChange={(e) => setSource(e.target.value)}>
              <option value="OWN_LABEL">Own label</option>
              <option value="PARTNER">Partner product</option>
            </ASelect>
          </AField>
          <AField label={source === "PARTNER" ? "Unit purchase cost (ETB)" : "Unit cost (ETB)"} hint={source === "PARTNER" ? "Required for wholesale agreements." : "Optional: used for margin reporting."}>
            <AInput name="unitCost" inputMode="decimal" defaultValue={values.unitCost} />
          </AField>
          {source === "PARTNER" && (
            <>
              <AField label="Supplier">
                <ASelect name="supplierId" value={supplierId} onChange={(e) => setSupplierId(e.target.value)} required>
                  <option value="">Choose…</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.type.toLowerCase()}){s.isActive ? "" : " — inactive"}
                    </option>
                  ))}
                </ASelect>
              </AField>
              <AField label="Agreement" hint={supplierId && supplierAgreements.length === 0 ? "This supplier has no agreements yet." : undefined}>
                <ASelect name="agreementId" defaultValue={values.agreementId} key={supplierId} required>
                  <option value="">Choose…</option>
                  {supplierAgreements.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </ASelect>
              </AField>
            </>
          )}
          <AField label="Internal notes" className="md:col-span-2">
            <ATextarea name="internalNotes" rows={2} defaultValue={values.internalNotes} maxLength={2000} />
          </AField>
        </div>
      </section>

      <button type="submit" className={aBtn}>
        {submitLabel}
      </button>
    </form>
  );
}
