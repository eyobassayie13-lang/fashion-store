import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ACCESSORY_CATEGORIES } from "@/server/catalog";
import { CatalogView } from "@/components/store/catalog-view";

type Props = PageProps<"/accessories/[[...category]]">;

async function category(slugs: string[] | undefined) {
  if (!slugs?.length) return null;
  if (slugs.length > 1 || !ACCESSORY_CATEGORIES.includes(slugs[0])) notFound();
  const c = await prisma.category.findUnique({ where: { slug: slugs[0] }, select: { name: true, slug: true, description: true } });
  if (!c) notFound();
  return c;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await category((await params).category);
  return {
    title: c ? c.name : "Accessories",
    description: c?.description ?? "Leather bags, shoes, belts and watches chosen to finish an outfit quietly.",
  };
}

export default async function AccessoriesPage({ params, searchParams }: Props) {
  const c = await category((await params).category);
  return (
    <CatalogView
      basePath={c ? `/accessories/${c.slug}` : "/accessories"}
      searchParams={await searchParams}
      fixed={{ categoryIn: ACCESSORY_CATEGORIES, category: c?.slug }}
      title={c ? c.name : "Accessories"}
      intro={c?.description ?? "Leather bags, shoes, belts and watches, chosen to finish an outfit quietly."}
      crumbs={c ? [{ label: "Home", href: "/" }, { label: "Accessories", href: "/accessories" }, { label: c.name }] : [{ label: "Home", href: "/" }, { label: "Accessories" }]}
    />
  );
}
