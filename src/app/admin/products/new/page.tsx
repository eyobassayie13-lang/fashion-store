import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/session";
import { productFormOptions } from "@/server/admin/options";
import { createProduct } from "../../actions/products";
import { ProductDetailsForm } from "@/components/admin/product-details-form";
import { Card, Flash, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "New product" };

export default async function NewProductPage({ searchParams }: PageProps<"/admin/products/new">) {
  await requireAdmin();
  const [opts, sp] = await Promise.all([productFormOptions(), searchParams]);
  return (
    <>
      <PageHeader title="New product" subtitle="Products start as drafts. Add images and variants, then publish." back={{ href: "/admin/products", label: "Products" }} />
      <Flash sp={sp} />
      <Card>
        <ProductDetailsForm
          action={createProduct}
          submitLabel="Create draft"
          {...opts}
          values={{
            name: "", slug: "", description: "", gender: "WOMEN", categoryId: "", price: "", material: "", careInstructions: "", fitDescription: "",
            isFeatured: false, isNewArrival: true, isStatement: false, seoTitle: "", seoDescription: "", source: "OWN_LABEL", supplierId: "", agreementId: "", unitCost: "", internalNotes: "",
          }}
        />
      </Card>
    </>
  );
}
