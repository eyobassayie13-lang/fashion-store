import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import { ORDER_STATUSES, label } from "@/server/orders/state-machine";
import { normalizePhone } from "@/lib/phone";
import { formatDateTime, formatETB } from "@/lib/format";
import { AInput, ASelect, Flash, PageHeader, Pill, Table, aBtnOutline, orderStatusTone } from "@/components/admin/ui";
import { Pagination } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Orders" };
const PER_PAGE = 30;

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdmin();
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).trim() : "");
  const q = one("q");
  const status = one("status");
  const payment = one("payment");
  const page = Math.max(1, Number(one("page")) || 1);

  const phone = q ? normalizePhone(q) : null;
  const where: Prisma.OrderWhereInput = {
    ...(q
      ? {
          OR: [
            { orderNumber: { contains: q, mode: "insensitive" } },
            { customerName: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            ...(phone ? [{ phone }] : []),
          ],
        }
      : {}),
    ...((ORDER_STATUSES as readonly string[]).includes(status) ? { status: status as OrderStatus } : {}),
    ...(payment === "COD" ? { paymentMethod: "CASH_ON_DELIVERY" } : payment === "ONLINE" ? { paymentMethod: { not: "CASH_ON_DELIVERY" } } : {}),
  };
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      select: {
        id: true, orderNumber: true, customerName: true, phone: true, subcity: true, status: true, paymentMethod: true, paymentStatus: true, totalCents: true, createdAt: true, isDemo: true,
        _count: { select: { items: true } },
      },
    }),
    prisma.order.count({ where }),
  ]);
  const href = (p: number) => {
    const params = new URLSearchParams(Object.entries({ q, status, payment }).filter(([, v]) => v));
    if (p > 1) params.set("page", String(p));
    return `/admin/orders${params.size ? `?${params}` : ""}`;
  };

  return (
    <>
      <PageHeader title="Orders" subtitle={`${total} orders`} />
      <Flash sp={sp} />
      <form className="mb-4 flex flex-wrap gap-2">
        <AInput name="q" defaultValue={q} placeholder="Order number, name, phone or email" className="max-w-xs" />
        <ASelect name="status" defaultValue={status} className="max-w-48">
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {label(s)}
            </option>
          ))}
        </ASelect>
        <ASelect name="payment" defaultValue={payment} className="max-w-40">
          <option value="">Any payment</option>
          <option value="COD">Cash on delivery</option>
          <option value="ONLINE">Online</option>
        </ASelect>
        <button className={aBtnOutline}>Filter</button>
      </form>
      <Table>
        <thead>
          <tr>
            <th>Order</th>
            <th>Customer</th>
            <th>Placed</th>
            <th>Status</th>
            <th>Payment</th>
            <th className="text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>
                <Link href={`/admin/orders/${o.id}`} className="font-medium hover:underline">
                  {o.orderNumber}
                </Link>
                <span className="block text-xs text-muted-foreground">
                  {o._count.items} item(s){o.isDemo && <span className="ml-1.5 font-semibold text-brand">· Sandbox</span>}
                </span>
              </td>
              <td>
                {o.customerName}
                <span className="block text-xs text-muted-foreground">
                  {o.phone} · {o.subcity}
                </span>
              </td>
              <td className="whitespace-nowrap text-xs">{formatDateTime(o.createdAt)}</td>
              <td>
                <Pill tone={orderStatusTone(o.status)}>{label(o.status)}</Pill>
              </td>
              <td className="text-xs">
                {o.paymentMethod === "CASH_ON_DELIVERY" ? "COD" : o.paymentMethod.toLowerCase()} · {o.paymentStatus.toLowerCase().replace(/_/g, " ")}
              </td>
              <td className="text-right tabular-nums">{formatETB(o.totalCents)}</td>
            </tr>
          ))}
          {orders.length === 0 && (
            <tr>
              <td colSpan={6} className="py-10 text-center text-muted-foreground">
                No orders match.
              </td>
            </tr>
          )}
        </tbody>
      </Table>
      <Pagination page={page} pageCount={Math.max(1, Math.ceil(total / PER_PAGE))} hrefFor={href} />
    </>
  );
}
