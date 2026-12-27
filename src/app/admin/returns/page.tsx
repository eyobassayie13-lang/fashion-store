import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";
import { updateReturnRequest } from "../actions/orders";
import { AInput, ASelect, Flash, PageHeader, Pill, Table, aBtnOutline } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Returns" };

export default async function ReturnsPage({ searchParams }: PageProps<"/admin/returns">) {
  await requireAdmin();
  const sp = await searchParams;
  const open = sp.show !== "all";
  const requests = await prisma.returnRequest.findMany({
    where: open ? { status: { in: ["REQUESTED", "APPROVED", "RECEIVED"] } } : {},
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { order: { select: { id: true, orderNumber: true, customerName: true, phone: true } }, orderItem: { select: { productName: true, size: true, color: true } } },
  });
  return (
    <>
      <PageHeader
        title="Returns & exchanges"
        subtitle="Approve, receive and complete requests here. Refunds are recorded on the order."
        actions={<Link href={open ? "/admin/returns?show=all" : "/admin/returns"} className={aBtnOutline}>{open ? "Show all" : "Open only"}</Link>}
      />
      <Flash sp={sp} />
      <Table>
        <thead>
          <tr>
            <th>Request</th>
            <th>Item</th>
            <th>Reason</th>
            <th>Status</th>
            <th>Update</th>
          </tr>
        </thead>
        <tbody>
          {requests.map((r) => (
            <tr key={r.id}>
              <td>
                <Link href={`/admin/orders/${r.order.id}`} className="font-medium hover:underline">
                  {r.order.orderNumber}
                </Link>
                <span className="block text-xs text-muted-foreground">
                  {r.order.customerName} · {formatDateTime(r.createdAt)}
                </span>
              </td>
              <td className="text-xs">
                {r.type === "EXCHANGE" ? "Exchange" : "Return"} ×{r.quantity}: {r.orderItem.productName} ({r.orderItem.color}, {r.orderItem.size})
                {r.exchangeSize && ` → ${r.exchangeSize}`}
              </td>
              <td className="max-w-xs text-xs text-ink-soft">{r.reason}</td>
              <td>
                <Pill tone={r.status === "COMPLETED" ? "green" : r.status === "REJECTED" ? "red" : "amber"}>{r.status.toLowerCase()}</Pill>
              </td>
              <td>
                <form action={updateReturnRequest} className="flex flex-wrap items-center gap-1.5">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="returnTo" value="/admin/returns" />
                  <ASelect name="status" defaultValue={r.status} className="h-7 w-28 text-xs">
                    {["REQUESTED", "APPROVED", "REJECTED", "RECEIVED", "COMPLETED"].map((s) => (
                      <option key={s} value={s}>
                        {s.toLowerCase()}
                      </option>
                    ))}
                  </ASelect>
                  <label className="flex items-center gap-1 text-xs">
                    <input type="checkbox" name="restock" defaultChecked className="accent-ink" /> Restock
                  </label>
                  <AInput name="resolutionNote" defaultValue={r.resolutionNote ?? ""} placeholder="Note" className="h-7 w-32 text-xs" />
                  <button className="text-xs underline">Save</button>
                </form>
              </td>
            </tr>
          ))}
          {requests.length === 0 && (
            <tr>
              <td colSpan={5} className="py-8 text-center text-muted-foreground">
                No return requests.
              </td>
            </tr>
          )}
        </tbody>
      </Table>
    </>
  );
}
