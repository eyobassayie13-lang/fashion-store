import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { customerLabel, type OrderStatusT } from "@/server/orders/state-machine";
import { formatDate } from "@/lib/format";
import { ProductImageFrame } from "@/components/store/product-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, Price } from "@/components/ui/misc";

export const metadata: Metadata = { title: "My orders", robots: { index: false } };

export default async function OrdersPage() {
  const user = await requireUser("/account/orders");
  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      orderNumber: true,
      status: true,
      totalCents: true,
      createdAt: true,
      items: { select: { id: true, imageUrl: true, productName: true }, take: 4 },
      _count: { select: { items: true } },
    },
  });
  if (orders.length === 0) {
    return (
      <EmptyState title="No orders yet" action={<ButtonLink href="/new">Shop new in</ButtonLink>}>
        When you place an order it will appear here.
      </EmptyState>
    );
  }
  return (
    <ul className="space-y-4">
      {orders.map((o) => (
        <li key={o.orderNumber}>
          <Link href={`/account/orders/${o.orderNumber}`} className="block border border-line bg-surface p-5 hover:border-ink">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold">{o.orderNumber}</p>
              <p className="text-xs text-muted">{formatDate(o.createdAt)}</p>
            </div>
            <div className="mt-4 flex items-end justify-between gap-4">
              <ul className="flex gap-2">
                {o.items.map((i) => (
                  <li key={i.id} className="w-14">
                    <ProductImageFrame src={i.imageUrl} alt={i.productName} sizes="3.5rem" />
                  </li>
                ))}
                {o._count.items > 4 && <li className="self-center text-xs text-muted">+{o._count.items - 4}</li>}
              </ul>
              <div className="text-right">
                <p className="text-sm">{customerLabel(o.status as OrderStatusT)}</p>
                <Price cents={o.totalCents} className="text-sm font-semibold" />
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
