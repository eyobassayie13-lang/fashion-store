import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";
import { moderateReview } from "../actions/store";
import { Flash, PageHeader, Pill, aBtn, aBtnOutline } from "@/components/admin/ui";
import { Stars } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Reviews" };

export default async function ReviewsPage({ searchParams }: PageProps<"/admin/reviews">) {
  await requireAdmin();
  const sp = await searchParams;
  const show = sp.show === "all" ? "all" : "pending";
  const reviews = await prisma.review.findMany({
    where: show === "pending" ? { status: "PENDING" } : {},
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { product: { select: { id: true, name: true } }, user: { select: { name: true, phone: true } } },
  });
  return (
    <>
      <PageHeader
        title="Reviews"
        subtitle="Only customers with a delivered order for the product can review it. Reviews appear in the shop after approval."
        actions={
          <Link href={show === "all" ? "/admin/reviews" : "/admin/reviews?show=all"} className={aBtnOutline}>
            {show === "all" ? "Pending only" : "Show all"}
          </Link>
        }
      />
      <Flash sp={sp} />
      {reviews.length === 0 && <p className="text-sm text-muted-foreground">No reviews waiting for moderation.</p>}
      <ul className="space-y-4">
        {reviews.map((r) => (
          <li key={r.id} className="border border-line bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <Stars rating={r.rating} />
                <Link href={`/admin/products/${r.product.id}`} className="text-sm font-medium hover:underline">
                  {r.product.name}
                </Link>
                <Pill tone={r.status === "APPROVED" ? "green" : r.status === "REJECTED" ? "red" : "amber"}>{r.status.toLowerCase()}</Pill>
              </div>
              <p className="text-xs text-muted-foreground">
                {r.user.name} · {r.user.phone} · {formatDateTime(r.createdAt)}
              </p>
            </div>
            {r.title && <p className="mt-3 font-semibold">{r.title}</p>}
            <p className="mt-1 whitespace-pre-line text-sm text-ink-soft">{r.body}</p>
            {r.sizeWorn && <p className="mt-1 text-xs text-muted-foreground">Size: {r.sizeWorn}</p>}
            <form action={moderateReview} className="mt-4 flex gap-2">
              <input type="hidden" name="id" value={r.id} />
              {r.status !== "APPROVED" && (
                <button name="decision" value="APPROVED" className={aBtn}>
                  Approve
                </button>
              )}
              {r.status !== "REJECTED" && (
                <button name="decision" value="REJECTED" className={aBtnOutline}>
                  Reject
                </button>
              )}
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
