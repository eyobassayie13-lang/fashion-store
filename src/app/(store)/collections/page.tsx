import { onSale } from "@/server/visibility";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { Breadcrumbs, EmptyState } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Collections" };

export default async function CollectionsPage() {
  const collections = await prisma.collection.findMany({
    where: { isActive: true, products: { some: { product: { ...onSale() } } } },
    select: { name: true, slug: true, description: true, imageUrl: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return (
    <div className="mx-auto max-w-screen-2xl px-5 pt-8 lg:px-10">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Collections" }]} />
      <h1 className="display mb-10 mt-4 text-4xl lg:text-5xl">Collections</h1>
      {collections.length === 0 ? (
        <EmptyState title="Collections are coming soon" />
      ) : (
        <ul className="grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((c) => (
            <li key={c.slug}>
              <Link href={`/collections/${c.slug}`} className="group block">
                <div className="relative aspect-[4/5] overflow-hidden bg-stone">
                  {c.imageUrl && <Image src={c.imageUrl} alt="" fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" unoptimized={c.imageUrl.endsWith(".svg")} className="object-cover transition-transform duration-700 group-hover:scale-[1.02]" />}
                </div>
                <h2 className="display mt-4 text-2xl">{c.name}</h2>
                {c.description && <p className="mt-1 text-sm text-muted">{c.description}</p>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
