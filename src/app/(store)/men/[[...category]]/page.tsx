import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { CatalogView } from "@/components/store/catalog-view";
import { ACCESSORY_CATEGORIES } from "@/server/catalog";

type Props = PageProps<"/men/[[...category]]">;

async function category(slugs: string[] | undefined) {
  if (!slugs?.length) return null;
  if (slugs.length > 1) notFound();
  const c = await prisma.category.findUnique({ where: { slug: slugs[0] }, select: { name: true, slug: true, description: true } });
  if (!c || ACCESSORY_CATEGORIES.includes(c.slug)) notFound();
  return c;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await category((await params).category);
  return {
    title: c ? `Men's ${c.name.toLowerCase()}` : "Men",
    description: c?.description ?? "Contemporary menswear: everyday essentials, smart-casual pieces and selected statement items.",
  };
}

export default async function MenPage({ params, searchParams }: Props) {
  const c = await category((await params).category);
  return (
    <CatalogView
      basePath={c ? `/men/${c.slug}` : "/men"}
      searchParams={await searchParams}
      fixed={{ gender: "MEN", category: c?.slug, categoryNotIn: ACCESSORY_CATEGORIES }}
      title={c ? `Men's ${c.name.toLowerCase()}` : "Men"}
      intro={c?.description ?? "Everyday essentials, smart-casual pieces and a few statement items, chosen for how they wear."}
      crumbs={c ? [{ label: "Home", href: "/" }, { label: "Men", href: "/men" }, { label: c.name }] : [{ label: "Home", href: "/" }, { label: "Men" }]}
    />
  );
}
