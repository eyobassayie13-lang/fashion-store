import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { CatalogView } from "@/components/store/catalog-view";
import { ACCESSORY_CATEGORIES } from "@/server/catalog";

type Props = PageProps<"/women/[[...category]]">;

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
    title: c ? `Women's ${c.name.toLowerCase()}` : "Women",
    description: c?.description ?? "Contemporary womenswear: everyday essentials, smart-casual pieces and selected statement items.",
  };
}

export default async function WomenPage({ params, searchParams }: Props) {
  const c = await category((await params).category);
  return (
    <CatalogView
      basePath={c ? `/women/${c.slug}` : "/women"}
      searchParams={await searchParams}
      fixed={{ gender: "WOMEN", category: c?.slug, categoryNotIn: ACCESSORY_CATEGORIES }}
      title={c ? `Women's ${c.name.toLowerCase()}` : "Women"}
      intro={c?.description ?? "Everyday essentials, smart-casual pieces and a few statement items, chosen for how they wear."}
      crumbs={c ? [{ label: "Home", href: "/" }, { label: "Women", href: "/women" }, { label: c.name }] : [{ label: "Home", href: "/" }, { label: "Women" }]}
    />
  );
}
