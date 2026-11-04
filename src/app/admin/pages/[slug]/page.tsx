import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { savePage } from "../../actions/store";
import { EDITABLE_PAGES } from "@/lib/content-pages";
import { AField, AInput, ATextarea, Card, Flash, PageHeader, aBtn } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Edit page" };

export default async function EditPage({ params, searchParams }: PageProps<"/admin/pages/[slug]">) {
  await requireAdmin();
  const { slug } = await params;
  const sp = await searchParams;
  const def = EDITABLE_PAGES.find((p) => p.slug === slug);
  if (!def) notFound();
  const page = await prisma.contentPage.findUnique({ where: { slug } });
  return (
    <>
      <PageHeader
        title={page?.title ?? def.title}
        back={{ href: "/admin/pages", label: "Pages" }}
        actions={
          <Link href={`/pages/${slug}`} target="_blank" className="text-xs underline">
            View ↗
          </Link>
        }
      />
      <Flash sp={sp} />
      <Card>
        <form action={savePage} className="space-y-4">
          <input type="hidden" name="slug" value={slug} />
          <AField label="Title">
            <AInput name="title" defaultValue={page?.title ?? def.title} required />
          </AField>
          <AField label="Content" hint="Formatting: “## Heading”, “- bullet point”, **bold**, [link text](/pages/contact). Leave a blank line between paragraphs.">
            <ATextarea name="body" rows={24} defaultValue={page?.body ?? ""} className="font-mono text-[0.8rem]" />
          </AField>
          <button className={aBtn}>Save page</button>
        </form>
      </Card>
    </>
  );
}
