import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { RichText } from "@/components/store/rich-text";

type Props = PageProps<"/pages/[slug]">;

async function load(slug: string) {
  return prisma.contentPage.findUnique({ where: { slug } });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await load((await params).slug);
  return page ? { title: page.title } : {};
}

export default async function ContentPageView({ params }: Props) {
  const page = await load((await params).slug);
  if (!page) notFound();
  return (
    <article className="mx-auto max-w-2xl px-4 py-12 lg:py-16">
      <h1 className="display text-4xl lg:text-5xl">{page.title}</h1>
      <p className="mt-3 text-xs text-muted">Last updated {formatDate(page.updatedAt)}</p>
      <div className="prose-content mt-10">
        <RichText text={page.body} />
      </div>
    </article>
  );
}
