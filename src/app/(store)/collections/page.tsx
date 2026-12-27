import { onSale } from "@/server/visibility";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { EmptyState } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Collections" };

export default async function CollectionsPage() {
  const collections = await prisma.collection.findMany({
    where: { isActive: true, products: { some: { product: { ...onSale() } } } },
    select: { name: true, slug: true, description: true, imageUrl: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return (
    <div>
      <header className="bg-mist px-5 pb-8 pt-5 lg:px-10 lg:pb-12 lg:pt-8">
        <h1 className="display display-xl">Collections</h1>
      </header>
      {collections.length === 0 ? (
        <EmptyState title="Collections are coming soon" />
      ) : (
        <ul className="grid gap-0.5 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((c) => (
            <li key={c.slug}>
              <Link href={`/collections/${c.slug}`} className="group relative block focus-visible:-outline-offset-3">
                <div className="relative aspect-[4/5] overflow-hidden bg-stone">
                  {c.imageUrl && <Image src={c.imageUrl} alt="" fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" unoptimized={c.imageUrl.endsWith(".svg")} className="object-cover" />}
                </div>
                <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-surface px-4 py-3">
                  <h2 className="display display-s group-hover:text-brand">{c.name}</h2>
                {c.description && <p className="mt-1 text-ink-soft">{c.description}</p>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
