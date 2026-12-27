import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { CatalogView } from "@/components/store/catalog-view";

type Props = PageProps<"/collections/[slug]">;

async function load(slug: string) {
  return prisma.collection.findFirst({ where: { slug, isActive: true }, select: { name: true, slug: true, description: true, imageUrl: true } });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await load((await params).slug);
  if (!c) return {};
  return { title: c.name, description: c.description ?? undefined, openGraph: c.imageUrl ? { images: [c.imageUrl] } : undefined };
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const c = await load((await params).slug);
  if (!c) notFound();
  return (
    <CatalogView
      basePath={`/collections/${c.slug}`}
      searchParams={await searchParams}
      fixed={{ collection: c.slug }}
      title={c.name}
      intro={c.description}
      crumbs={[{ label: "Home", href: "/" }, { label: "Collections", href: "/collections" }, { label: c.name }]}
    />
  );
}
