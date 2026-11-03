import type { Metadata } from "next";
import { CatalogView } from "@/components/store/catalog-view";

export const metadata: Metadata = { title: "New in", description: "The latest arrivals for women and men." };

export default async function NewInPage({ searchParams }: PageProps<"/new">) {
  return (
    <CatalogView
      basePath="/new"
      searchParams={await searchParams}
      fixed={{ newArrivals: true }}
      title="New in"
      intro="The latest pieces to arrive, for women and men."
      crumbs={[{ label: "Home", href: "/" }, { label: "New in" }]}
    />
  );
}
