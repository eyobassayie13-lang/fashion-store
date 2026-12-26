import Link from "next/link";
import type { CustomerOrder } from "@/server/customer-orders";
import { customerLabel, type OrderStatusT } from "@/server/orders/state-machine";
import { formatDate, formatDateTime } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { ProductImageFrame } from "./product-card";
import { Price } from "@/components/ui/misc";

const STEPS: { label: string; reached: OrderStatusT[] }[] = [
  { label: "Placed", reached: ["PENDING_PAYMENT", "PAYMENT_PENDING", "PAID", "CONFIRMED", "PROCESSING", "READY_FOR_DISPATCH", "SHIPPED", "DELIVERED", "RETURN_REQUESTED", "RETURNED", "REFUNDED"] },
  { label: "Confirmed", reached: ["PAID", "CONFIRMED", "PROCESSING", "READY_FOR_DISPATCH", "SHIPPED", "DELIVERED", "RETURN_REQUESTED", "RETURNED", "REFUNDED"] },
  { label: "Preparing", reached: ["PROCESSING", "READY_FOR_DISPATCH", "SHIPPED", "DELIVERED", "RETURN_REQUESTED", "RETURNED", "REFUNDED"] },
  { label: "On its way", reached: ["SHIPPED", "DELIVERED", "RETURN_REQUESTED", "RETURNED", "REFUNDED"] },
  { label: "Delivered", reached: ["DELIVERED", "RETURN_REQUESTED", "RETURNED", "REFUNDED"] },
];

const PAYMENT_LABEL: Record<string, string> = {
  CASH_ON_DELIVERY: "Pay on delivery",
  MOCK: "Test payment",
  CHAPA: "Chapa",
  ARIFPAY: "ArifPay",
};

export function OrderDetail({ order, actions }: { order: CustomerOrder; actions?: React.ReactNode }) {
  const status = order.status as OrderStatusT;
  const cancelled = status === "CANCELLED";

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="space-y-10 lg:col-span-8">
        {order.isDemo && (
          <p role="note" className="border-l-2 border-accent bg-accent-soft/60 px-4 py-3 text-sm text-ink-soft">
            Sandbox order from the demonstration store. No payment was taken and nothing will be delivered.
          </p>
        )}
        <section aria-label="Order progress" className="bg-surface p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-lg font-semibold">{customerLabel(status)}</p>
            <p className="text-xs text-muted">Placed {formatDateTime(order.createdAt)}</p>
          </div>
          {!cancelled ? (
            <ol className="mt-6 grid grid-cols-5 gap-1">
              {STEPS.map((s) => {
                const done = s.reached.includes(status);
                return (
                  <li key={s.label} className="text-center">
                    <span className={`block h-1 ${done ? "bg-ink" : "bg-line"}`} />
                    <span className={`mt-2 block text-[0.68rem] sm:text-xs ${done ? "text-ink" : "text-muted"}`}>{s.label}</span>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="mt-3 text-sm text-muted">This order was cancelled. If you paid online, our team will contact you about your refund.</p>
          )}
          {order.shipment && (order.shipment.courierName || order.shipment.trackingReference) && (
            <p className="mt-5 border-t border-line pt-4 text-sm">
              Delivery by {order.shipment.courierName ?? order.shipment.provider ?? "our courier"}
              {order.shipment.courierPhone && <> · {formatPhone(order.shipment.courierPhone)}</>}
              {order.shipment.trackingReference && <> · Ref {order.shipment.trackingReference}</>}
            </p>
          )}
        </section>

        <section aria-labelledby="items-title">
          <h2 id="items-title" className="text-xs font-semibold uppercase tracking-wider">
            Items
          </h2>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {order.items.map((i) => (
              <li key={i.id} className="flex gap-4 py-4">
                <Link href={`/products/${i.productSlug}`} className="w-20 shrink-0">
                  <ProductImageFrame src={i.imageUrl} alt={i.productName} sizes="5rem" />
                </Link>
                <div className="flex-1 text-sm">
                  <Link href={`/products/${i.productSlug}`} className="font-medium hover:underline">
                    {i.productName}
                  </Link>
                  <p className="mt-1 text-xs text-muted">
                    {i.color} · Size {i.size} · Qty {i.quantity}
                  </p>
                  {i.returnRequests.map((r) => (
                    <p key={r.id} className="mt-1 text-xs text-accent">
                      {r.type === "EXCHANGE" ? "Exchange" : "Return"} requested {formatDate(r.createdAt)} · {r.status.toLowerCase().replace(/_/g, " ")}
                    </p>
                  ))}
                </div>
                <Price cents={i.lineTotalCents} className="text-sm" />
              </li>
            ))}
          </ul>
        </section>
        {actions}
      </div>

      <aside className="space-y-6 lg:col-span-4">
        <section className="bg-surface p-6 text-sm">
          <h2 className="text-xs font-semibold uppercase tracking-wider">Summary</h2>
          <dl className="mt-4 space-y-2">
            <Row label="Subtotal" cents={order.subtotalCents} />
            {order.discountCents > 0 && <Row label={`Discount${order.discountCodeText ? ` (${order.discountCodeText})` : ""}`} cents={-order.discountCents} />}
            <div className="flex justify-between">
              <dt>Delivery</dt>
              <dd>{order.deliveryFeeCents === 0 ? "Free" : <Price cents={order.deliveryFeeCents} />}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd>
                <Price cents={order.totalCents} />
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-muted">
            {PAYMENT_LABEL[order.paymentMethod] ?? order.paymentMethod} · {order.paymentStatus === "PAID" ? "Paid" : order.paymentStatus === "REFUNDED" ? "Refunded" : "Not yet paid"}
          </p>
        </section>
        <section className="bg-surface p-6 text-sm">
          <h2 className="text-xs font-semibold uppercase tracking-wider">Delivery to</h2>
          <address className="mt-3 space-y-0.5 not-italic text-ink-soft">
            <p className="text-ink">{order.customerName}</p>
            <p>{formatPhone(order.phone)}</p>
            <p>{order.addressLine}</p>
            <p>
              {order.subcity}, {order.city}
            </p>
            {order.deliveryInstructions && <p className="pt-2 text-xs">“{order.deliveryInstructions}”</p>}
          </address>
          {order.deliveryEstimate && !order.deliveredAt && <p className="mt-3 text-xs text-muted">Estimated: {order.deliveryEstimate}</p>}
          {order.deliveredAt && <p className="mt-3 text-xs text-muted">Delivered {formatDate(order.deliveredAt)}</p>}
        </section>
      </aside>
    </div>
  );
}

function Row({ label, cents }: { label: string; cents: number }) {
  return (
    <div className="flex justify-between">
      <dt>{label}</dt>
      <dd className={cents < 0 ? "text-success" : ""}>
        {cents < 0 && "−"}
        <Price cents={Math.abs(cents)} />
      </dd>
    </div>
  );
}
