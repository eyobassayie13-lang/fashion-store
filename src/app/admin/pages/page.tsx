import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";
import { Flash, PageHeader, Table } from "@/components/admin/ui";
import { EDITABLE_PAGES } from "@/lib/content-pages";

export const metadata: Metadata = { title: "Pages" };


export default async function PagesPage({ searchParams }: PageProps<"/admin/pages">) {
  await requireAdmin();
  const sp = await searchParams;
  const pages = await prisma.contentPage.findMany();
  return (
    <>
      <PageHeader title="Pages" subtitle="Store information pages linked from the footer. Have legal pages reviewed by a qualified professional before launch." />
      <Flash sp={sp} />
      <Table>
        <tbody>
          {EDITABLE_PAGES.map((p) => {
            const saved = pages.find((x) => x.slug === p.slug);
            return (
              <tr key={p.slug}>
                <td>
                  <Link href={`/admin/pages/${p.slug}`} className="font-medium hover:underline">
                    {saved?.title ?? p.title}
                  </Link>
                </td>
                <td className="text-xs text-muted-foreground">/pages/{p.slug}</td>
                <td className="text-xs text-muted-foreground">{saved ? `Updated ${formatDateTime(saved.updatedAt)}` : "Not written yet"}</td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </>
  );
}
