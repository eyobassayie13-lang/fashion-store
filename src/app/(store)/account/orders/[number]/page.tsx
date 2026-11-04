import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { findCustomerOrder } from "@/server/customer-orders";
import { getSettings } from "@/server/settings";
import { checkTransition, type OrderStatusT, type PaymentMethodT, type PaymentStatusT } from "@/server/orders/state-machine";
import { cancelMyOrder } from "../../../actions/account";
import { retryPayment } from "../../../actions/checkout";
import { OrderDetail } from "@/components/store/order-detail";
import { ReturnRequestForm } from "@/components/store/account-forms";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Order details", robots: { index: false } };

export default async function AccountOrderPage({ params }: PageProps<"/account/orders/[number]">) {
  const { number } = await params;
  const user = await requireUser(`/account/orders/${number}`);
  const order = await findCustomerOrder(number, { userId: user.id });
  if (!order) notFound();
  const settings = await getSettings();
  const status = order.status as OrderStatusT;

  const canCancel = checkTransition(status, "CANCELLED", {
    actor: "customer",
    paymentMethod: order.paymentMethod as PaymentMethodT,
    paymentStatus: order.paymentStatus as PaymentStatusT,
  }).ok;
  const canRetry = status === "PENDING_PAYMENT" && order.paymentMethod !== "CASH_ON_DELIVERY";

  const deadline = order.deliveredAt ? new Date(order.deliveredAt.getTime() + settings.returnWindowDays * 86400000) : null;
  const returnsOpen =
    (status === "DELIVERED" || status === "RETURN_REQUESTED") && deadline && deadline > new Date() && (settings.exchangesEnabled || settings.refundsEnabled);

  let returnItems: { id: string; label: string; maxQuantity: number; sizes: string[] }[] = [];
  if (returnsOpen) {
    const sizes = await prisma.orderItem.findMany({
      where: { orderId: order.id },
      select: { id: true, product: { select: { variants: { where: { isActive: true }, select: { size: true } } } } },
    });
    returnItems = order.items
      .map((i) => {
        const requested = i.returnRequests.filter((r) => r.status !== "REJECTED").reduce((n, r) => n + r.quantity, 0);
        const variants = sizes.find((s) => s.id === i.id)?.product?.variants ?? [];
        return { id: i.id, label: `${i.productName} (${i.color}, ${i.size})`, maxQuantity: i.quantity - requested, sizes: [...new Set(variants.map((v) => v.size))] };
      })
      .filter((i) => i.maxQuantity > 0);
  }

  return (
    <div>
      <Link href="/account/orders" className="text-sm text-muted hover:text-ink">
        ← All orders
      </Link>
      <h2 className="display mb-8 mt-3 text-3xl">Order {order.orderNumber}</h2>
      <OrderDetail
        order={order}
        actions={
          <div className="space-y-6">
            {canRetry && (
              <form action={retryPayment} className="bg-stone p-6">
                <input type="hidden" name="orderNumber" value={order.orderNumber} />
                <p className="text-sm">This order is awaiting payment.</p>
                <button type="submit" className="mt-4 h-11 bg-ink px-6 text-xs font-semibold uppercase tracking-wider text-paper">
                  Pay now
                </button>
              </form>
            )}
            {canCancel && (
              <form action={cancelMyOrder}>
                <input type="hidden" name="orderNumber" value={order.orderNumber} />
                <button type="submit" className="h-11 border border-danger px-6 text-xs font-semibold uppercase tracking-wider text-danger hover:bg-danger-soft">
                  Cancel order
                </button>
              </form>
            )}
            {returnsOpen && returnItems.length > 0 && deadline && (
              <section className="border border-line p-6">
                <h3 className="text-xs font-semibold uppercase tracking-wider">Return or exchange</h3>
                <p className="mb-5 mt-2 text-sm text-muted">
                  Available until {formatDate(deadline)}. See our{" "}
                  <Link href="/pages/returns" className="underline underline-offset-4">
                    returns policy
                  </Link>
                  .
                </p>
                <ReturnRequestForm items={returnItems} exchangesEnabled={settings.exchangesEnabled} refundsEnabled={settings.refundsEnabled} />
              </section>
            )}
          </div>
        }
      />
    </div>
  );
}
