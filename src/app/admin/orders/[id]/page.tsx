import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { allowedNextStatuses, label, type OrderStatusT } from "@/server/orders/state-machine";
import { bpsToPercent } from "@/server/accounting";
import { centsToBirrInput, formatDateTime, formatETB } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { addOrderNote, changeOrderStatus, recordRefund, saveShipment, updateReturnRequest } from "../../actions/orders";
import { AField, AInput, ASelect, ATextarea, Card, Flash, PageHeader, Pill, Table, aBtn, aBtnOutline, orderStatusTone } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Order" };

const ACTION_LABEL: Partial<Record<OrderStatusT, string>> = {
  CONFIRMED: "Confirm order",
  PROCESSING: "Start preparing",
  READY_FOR_DISPATCH: "Ready for dispatch",
  SHIPPED: "Mark dispatched",
  DELIVERED: "Mark delivered",
  CANCELLED: "Cancel order",
  RETURN_REQUESTED: "Open return",
  RETURNED: "Mark returned",
  REFUNDED: "Mark refunded",
};

export default async function AdminOrderPage({ params, searchParams }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const o = await prisma.order.findUnique({
    where: { id },
    include: {
      items: { include: { returnRequests: true } },
      statusHistory: { orderBy: { createdAt: "asc" } },
      notes: { orderBy: { createdAt: "desc" } },
      payments: { orderBy: { createdAt: "desc" }, include: { events: { orderBy: { receivedAt: "desc" }, take: 5 } } },
      refunds: { orderBy: { createdAt: "asc" } },
      shipment: true,
      user: { select: { id: true, name: true, phone: true } },
      deliveryZone: { select: { name: true } },
    },
  });
  if (!o) notFound();

  const status = o.status as OrderStatusT;
  const next = allowedNextStatuses(status, { actor: "admin", paymentMethod: o.paymentMethod, paymentStatus: o.paymentStatus, cashCollected: true });
  const isCod = o.paymentMethod === "CASH_ON_DELIVERY";
  const refunded = o.refunds.reduce((n, r) => n + r.amountCents, 0);
  const totals = o.items.reduce(
    (t, i) => ({ revenue: t.revenue + i.businessRevenueCents, payout: t.payout + i.supplierPayoutCents, cost: t.cost + (i.costCents ?? 0) }),
    { revenue: 0, payout: 0, cost: 0 },
  );

  return (
    <>
      <PageHeader
        title={`Order ${o.orderNumber}`}
        back={{ href: "/admin/orders", label: "Orders" }}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <Pill tone={orderStatusTone(status)}>{label(status)}</Pill>
            {o.isDemo && <Pill tone="neutral">Sandbox order · not a sale</Pill>}
            <span>Placed {formatDateTime(o.createdAt)}</span>
            <span>· {isCod ? "Cash on delivery" : o.paymentMethod.toLowerCase()} · payment {o.paymentStatus.toLowerCase().replace(/_/g, " ")}</span>
          </span>
        }
      />
      <Flash sp={sp} />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title="Next step">
            {next.length === 0 ? (
              <p className="text-sm text-muted-foreground">No further status changes are possible.</p>
            ) : (
              <div className="space-y-4">
                {next.map((to) => (
                  <form key={to} action={changeOrderStatus} className="flex flex-wrap items-center gap-3 border-b border-line pb-4 last:border-0 last:pb-0">
                    <input type="hidden" name="id" value={o.id} />
                    <input type="hidden" name="to" value={to} />
                    <button className={to === "CANCELLED" || to === "RETURNED" ? aBtnOutline : aBtn}>{ACTION_LABEL[to] ?? label(to)}</button>
                    {to === "DELIVERED" && isCod && status === "SHIPPED" && (
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" name="cashCollected" required className="size-4 accent-ink" /> Cash of {formatETB(o.totalCents)} collected
                      </label>
                    )}
                    {to === "RETURNED" && (
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" name="restock" defaultChecked className="size-4 accent-ink" /> Put all items back in stock
                      </label>
                    )}
                    <input name="note" placeholder="Note (optional)" className="h-9 min-w-48 flex-1 border border-line bg-surface px-2.5 text-sm" aria-label="Note for this change" />
                  </form>
                ))}
                {status === "PENDING_PAYMENT" && !isCod && (
                  <p className="text-xs text-muted-foreground">Online orders move to “Payment received” automatically once the payment is verified with the provider.</p>
                )}
              </div>
            )}
          </Card>

          <Card title="Items & accounting (internal)">
            <Table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th className="text-right">Qty</th>
                  <th className="text-right">Line total</th>
                  <th>Source / terms</th>
                  <th className="text-right">Partner payout</th>
                  <th className="text-right">Our revenue</th>
                </tr>
              </thead>
              <tbody>
                {o.items.map((i) => (
                  <tr key={i.id}>
                    <td>
                      {i.productId ? (
                        <Link href={`/admin/products/${i.productId}`} className="hover:underline">
                          {i.productName}
                        </Link>
                      ) : (
                        i.productName
                      )}
                      <span className="block text-xs text-muted-foreground">
                        {i.color} · {i.size} · {i.sku} · {formatETB(i.unitPriceCents)} each
                      </span>
                      {i.returnRequests.map((r) => (
                        <span key={r.id} className="mt-1 block text-xs text-brand">
                          {r.type.toLowerCase()} ×{r.quantity}: {r.status.toLowerCase()}
                        </span>
                      ))}
                    </td>
                    <td className="text-right tabular-nums">{i.quantity}</td>
                    <td className="text-right tabular-nums">{formatETB(i.lineTotalCents)}</td>
                    <td className="text-xs">
                      {i.source === "OWN_LABEL" ? (
                        "Own label"
                      ) : (
                        <>
                          {i.supplierId ? <Link href={`/admin/suppliers/${i.supplierId}`} className="hover:underline">{i.supplierName}</Link> : i.supplierName}
                          <span className="block text-muted-foreground">
                            {i.agreementType?.toLowerCase()}
                            {i.commissionBps != null && ` · ${bpsToPercent(i.commissionBps)}`}
                            {i.unitCostCents != null && ` · cost ${formatETB(i.unitCostCents)}`}
                          </span>
                        </>
                      )}
                    </td>
                    <td className="text-right tabular-nums">{formatETB(i.supplierPayoutCents)}</td>
                    <td className="text-right tabular-nums">{formatETB(i.businessRevenueCents)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
              <Dt label="Subtotal" v={formatETB(o.subtotalCents)} />
              <Dt label={`Discount${o.discountCodeText ? ` (${o.discountCodeText})` : ""}`} v={`−${formatETB(o.discountCents)}`} />
              <Dt label={`Delivery${o.deliveryZone ? ` (${o.deliveryZone.name})` : ""}`} v={formatETB(o.deliveryFeeCents)} />
              <Dt label="Customer total" v={formatETB(o.totalCents)} strong />
              <Dt label="Owed to partners" v={formatETB(totals.payout)} />
              <Dt label="Business revenue (after discount)" v={formatETB(totals.revenue - o.discountCents)} />
              <Dt label="Recorded cost of goods" v={formatETB(totals.cost)} />
              {refunded > 0 && <Dt label="Refunded" v={formatETB(refunded)} />}
            </dl>
            <p className="mt-3 text-[0.7rem] text-muted-foreground">Terms are frozen at the time of sale. Discounts are absorbed by the business, not partners.</p>
          </Card>

          {o.items.some((i) => i.returnRequests.length > 0) && (
            <Card title="Return & exchange requests">
              <ul className="space-y-4">
                {o.items.flatMap((i) =>
                  i.returnRequests.map((r) => (
                    <li key={r.id} className="border border-line p-4 text-sm">
                      <p className="font-medium">
                        {r.type === "EXCHANGE" ? "Exchange" : "Return"} ×{r.quantity}: {i.productName} ({i.color}, {i.size})
                        {r.exchangeSize && ` → size ${r.exchangeSize}`}
                      </p>
                      <p className="mt-1 text-ink-soft">“{r.reason}”</p>
                      <form action={updateReturnRequest} className="mt-3 flex flex-wrap items-center gap-2">
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="returnTo" value={`/admin/orders/${o.id}`} />
                        <ASelect name="status" defaultValue={r.status} className="max-w-36">
                          {["REQUESTED", "APPROVED", "REJECTED", "RECEIVED", "COMPLETED"].map((s) => (
                            <option key={s} value={s}>
                              {s.toLowerCase()}
                            </option>
                          ))}
                        </ASelect>
                        <label className="flex items-center gap-1.5 text-xs">
                          <input type="checkbox" name="restock" defaultChecked className="accent-ink" /> Restock when received
                        </label>
                        <AInput name="resolutionNote" defaultValue={r.resolutionNote ?? ""} placeholder="Resolution note" className="max-w-xs" />
                        <button className={aBtnOutline}>Update</button>
                      </form>
                    </li>
                  )),
                )}
              </ul>
            </Card>
          )}

          <Card title="Payments & refunds">
            {o.payments.length === 0 && <p className="text-sm text-muted-foreground">{isCod ? "Cash on delivery: payment is recorded when the order is marked delivered." : "No payment attempts yet."}</p>}
            {o.payments.length > 0 && (
              <Table>
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Provider</th>
                    <th>Status</th>
                    <th className="text-right">Amount</th>
                    <th>Verified</th>
                  </tr>
                </thead>
                <tbody>
                  {o.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="font-mono text-xs">
                        {p.reference}
                        {p.failureReason && <span className="block font-sans text-danger">{p.failureReason}</span>}
                      </td>
                      <td className="text-xs">{p.provider.toLowerCase()}</td>
                      <td>
                        <Pill tone={p.status === "SUCCEEDED" ? "green" : p.status === "FAILED" ? "red" : "amber"}>{p.status.toLowerCase()}</Pill>
                      </td>
                      <td className="text-right tabular-nums">{formatETB(p.amountCents)}</td>
                      <td className="text-xs">{p.verifiedAt ? formatDateTime(p.verifiedAt) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
            {o.refunds.length > 0 && (
              <ul className="mt-4 space-y-1 text-sm">
                {o.refunds.map((r) => (
                  <li key={r.id}>
                    Refunded {formatETB(r.amountCents)} via {r.method}
                    {r.reference && ` (${r.reference})`} · {formatDateTime(r.createdAt)}
                  </li>
                ))}
              </ul>
            )}
            {(o.paymentStatus === "PAID" || o.paymentStatus === "PARTIALLY_REFUNDED") && refunded < o.totalCents && (
              <form action={recordRefund} className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-4">
                <input type="hidden" name="id" value={o.id} />
                <AField label="Amount (ETB)">
                  <AInput name="amount" defaultValue={centsToBirrInput(o.totalCents - refunded)} required />
                </AField>
                <AField label="Paid back via">
                  <AInput name="method" placeholder="telebirr, bank transfer, cash…" required />
                </AField>
                <AField label="Reference">
                  <AInput name="reference" />
                </AField>
                <AField label="Reason">
                  <AInput name="reason" />
                </AField>
                <div className="sm:col-span-4">
                  <button className={aBtnOutline}>Record refund</button>
                  <p className="mt-1 text-[0.7rem] text-muted-foreground">Records a refund you have already paid. The system does not send money.</p>
                </div>
              </form>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Customer & delivery">
            <div className="space-y-1 text-sm">
              <p className="font-medium">{o.customerName}</p>
              <p>
                <a href={`tel:${o.phone}`} className="underline">
                  {formatPhone(o.phone)}
                </a>
              </p>
              {o.email && <p>{o.email}</p>}
              <p className="pt-2">{o.addressLine}</p>
              <p>
                {o.subcity}, {o.city}
              </p>
              {o.deliveryInstructions && <p className="text-ink-soft">Instructions: {o.deliveryInstructions}</p>}
              {o.customerNotes && <p className="text-ink-soft">Customer note: {o.customerNotes}</p>}
              <p className="pt-2 text-xs text-muted-foreground">{o.user ? `Account: ${o.user.name}` : "Guest checkout"}</p>
            </div>
          </Card>

          <Card title="Courier & tracking">
            <form action={saveShipment} className="space-y-3">
              <input type="hidden" name="id" value={o.id} />
              <p className="text-xs">
                Delivery status: <Pill>{(o.shipment?.status ?? "PENDING").toLowerCase().replace(/_/g, " ")}</Pill>
              </p>
              {(!o.shipment || ["PENDING", "ASSIGNED"].includes(o.shipment.status)) && (
                <AField label="Assignment">
                  <ASelect name="status" defaultValue={o.shipment?.status ?? "PENDING"}>
                    <option value="PENDING">Not yet assigned</option>
                    <option value="ASSIGNED">Assigned to courier</option>
                  </ASelect>
                </AField>
              )}
              <AField label="Delivery company">
                <AInput name="provider" defaultValue={o.shipment?.provider ?? ""} placeholder="In-house, or courier company" />
              </AField>
              <div className="grid grid-cols-2 gap-3">
                <AField label="Courier name">
                  <AInput name="courierName" defaultValue={o.shipment?.courierName ?? ""} />
                </AField>
                <AField label="Courier phone">
                  <AInput name="courierPhone" defaultValue={o.shipment?.courierPhone ? formatPhone(o.shipment.courierPhone) : ""} />
                </AField>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <AField label="Tracking reference">
                  <AInput name="trackingReference" defaultValue={o.shipment?.trackingReference ?? ""} />
                </AField>
                <AField label="Our delivery cost (ETB)">
                  <AInput name="deliveryCost" defaultValue={centsToBirrInput(o.shipment?.deliveryCostCents)} />
                </AField>
              </div>
              <AField label="Delivery notes">
                <AInput name="notes" defaultValue={o.shipment?.notes ?? ""} />
              </AField>
              <button className={aBtnOutline}>Save delivery details</button>
              <p className="text-[0.7rem] text-muted-foreground">Dispatch and delivery are recorded with the status buttons, which also update stock.</p>
            </form>
          </Card>

          <Card title="Internal notes">
            <form action={addOrderNote} className="space-y-2">
              <input type="hidden" name="id" value={o.id} />
              <ATextarea name="body" rows={2} placeholder="Visible to admins only" aria-label="New note" />
              <button className={aBtnOutline}>Add note</button>
            </form>
            <ul className="mt-4 space-y-3 text-sm">
              {o.notes.map((n) => (
                <li key={n.id} className="border-l-2 border-line pl-3">
                  <p className="whitespace-pre-line">{n.body}</p>
                  <p className="text-xs text-muted-foreground">
                    {n.authorName ?? "Admin"} · {formatDateTime(n.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="History">
            <ol className="space-y-2 text-sm">
              {o.statusHistory.map((h) => (
                <li key={h.id}>
                  <span className="font-medium">{label(h.toStatus)}</span>
                  <span className="block text-xs text-muted-foreground">
                    {formatDateTime(h.createdAt)} · {h.actorLabel ?? "System"}
                    {h.note && ` · ${h.note}`}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}

function Dt({ label, v, strong }: { label: string; v: string; strong?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={`tabular-nums ${strong ? "font-semibold" : ""}`}>{v}</dd>
    </div>
  );
}
