import type { Metadata } from "next";
import { CatalogView } from "@/components/store/catalog-view";

export const metadata: Metadata = { title: "Shop all", description: "The full collection of contemporary menswear and womenswear." };

export default async function ShopPage({ searchParams }: PageProps<"/shop">) {
  return (
    <CatalogView
      basePath="/shop"
      searchParams={await searchParams}
      fixed={{}}
      title="Shop all"
      crumbs={[{ label: "Home", href: "/" }, { label: "Shop all" }]}
    />
  );
}
