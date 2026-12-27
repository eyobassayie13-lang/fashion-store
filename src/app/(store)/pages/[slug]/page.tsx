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
    <article>
      <header className="bg-mist px-5 pb-7 pt-5 lg:px-10 lg:pb-10 lg:pt-8">
        <h1 className="display display-xl">{page.title}</h1>
        <p className="mt-3">Last updated {formatDate(page.updatedAt)}</p>
      </header>
      <div className="prose-content max-w-3xl px-5 pt-8 lg:px-10 lg:pt-12">
        <RichText text={page.body} />
      </div>
    </article>
  );
}
