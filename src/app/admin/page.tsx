import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { expireUnpaidOrders } from "@/server/orders/service";
import { lowStock, salesReport, type Range } from "@/server/admin/reports";
import { label } from "@/server/orders/state-machine";
import { formatDateTime, formatETB } from "@/lib/format";
import { Card, PageHeader, Pill, Stat, Table, orderStatusTone } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Dashboard" };

const RANGES: { v: Range; l: string }[] = [
  { v: "7", l: "7 days" },
  { v: "30", l: "30 days" },
  { v: "90", l: "90 days" },
  { v: "all", l: "All time" },
];

export default async function Dashboard({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const sp = await searchParams;
  const range: Range = RANGES.some((r) => r.v === sp.range) ? (sp.range as Range) : "30";

  // Housekeeping: release stock held by online orders that were never paid.
  await expireUnpaidOrders();

  const [report, low, recent, needsAction, pendingReviews, openReturns] = await Promise.all([
    salesReport(range),
    lowStock(12),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, orderNumber: true, customerName: true, status: true, totalCents: true, createdAt: true, paymentMethod: true },
    }),
    prisma.order.groupBy({ by: ["status"], where: { status: { in: ["PENDING_PAYMENT", "PAID", "CONFIRMED", "PROCESSING", "READY_FOR_DISPATCH", "SHIPPED", "RETURN_REQUESTED"] } }, _count: true }),
    prisma.review.count({ where: { status: "PENDING" } }),
    prisma.returnRequest.count({ where: { status: { in: ["REQUESTED", "APPROVED", "RECEIVED"] } } }),
  ]);

  const ownShare = report.grossSales ? Math.round((report.ownLabelSales / report.grossSales) * 100) : 0;

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Figures come from confirmed orders (paid online or confirmed for cash on delivery), excluding cancelled, returned and refunded orders."
        actions={
          <nav className="flex border border-line bg-surface text-xs" aria-label="Date range">
            {RANGES.map((r) => (
              <Link key={r.v} href={`/admin?range=${r.v}`} aria-current={r.v === range ? "true" : undefined} className={`px-3 py-2 ${r.v === range ? "bg-ink text-paper" : "hover:bg-stone"}`}>
                {r.l}
              </Link>
            ))}
          </nav>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Gross sales" value={formatETB(report.grossSales)} hint={`${report.orderCount} orders · before discounts`} />
        <Stat label="Business revenue" value={formatETB(report.businessRevenue)} hint="Own-label + wholesale + commissions − discounts" />
        <Stat label="Partner sales" value={formatETB(report.partnerSales)} hint={`Owed to partners: ${formatETB(report.partnerPayouts)}`} />
        <Stat label="Commissions earned" value={formatETB(report.commissions)} hint="Consignment & commission lines" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Own-label sales" value={formatETB(report.ownLabelSales)} hint={`${ownShare}% of gross`} />
        <Stat label="Wholesale-stock sales" value={formatETB(report.wholesaleSales)} />
        <Stat label="Discounts given" value={formatETB(report.discounts)} />
        <Stat label="Delivery fees charged" value={formatETB(report.deliveryFees)} hint={`Recorded delivery costs: ${formatETB(report.deliveryCost)}`} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Cost of goods (recorded)" value={formatETB(report.knownCost)} hint={report.linesWithoutCost ? `${report.linesWithoutCost} own-label/wholesale line(s) have no cost recorded` : "All lines have a cost"} />
        <Stat label="Partial refunds" value={formatETB(report.refunded)} hint="On orders still counted as sales" />
        <Stat
          label="Contribution margin"
          value={formatETB(report.contributionMargin)}
          hint={report.linesWithoutCost ? "Overstated: some costs missing" : "Revenue − costs + delivery − refunds"}
        />
        <Stat label="Collected from customers" value={formatETB(report.collected)} hint="Order totals incl. delivery" />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <Card title="Needs attention">
          <ul className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            {needsAction.map((s) => (
              <li key={s.status}>
                <Link href={`/admin/orders?status=${s.status}`} className="block border border-line p-3 hover:border-ink">
                  <span className="block text-xl font-semibold">{s._count}</span>
                  <span className="text-xs text-muted-foreground">{label(s.status)}</span>
                </Link>
              </li>
            ))}
            <li>
              <Link href="/admin/reviews" className="block border border-line p-3 hover:border-ink">
                <span className="block text-xl font-semibold">{pendingReviews}</span>
                <span className="text-xs text-muted-foreground">Reviews to moderate</span>
              </Link>
            </li>
            <li>
              <Link href="/admin/returns" className="block border border-line p-3 hover:border-ink">
                <span className="block text-xl font-semibold">{openReturns}</span>
                <span className="text-xs text-muted-foreground">Open return requests</span>
              </Link>
            </li>
          </ul>
        </Card>

        <Card title="Sales by source">
          <SourceBars rows={[
            { label: "Own label", value: report.ownLabelSales },
            { label: "Partner: consignment & commission", value: report.partnerSales - report.wholesaleSales },
            { label: "Partner: wholesale stock", value: report.wholesaleSales },
          ]} total={report.grossSales} />
          {report.bySupplier.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 text-[0.8125rem] font-medium text-muted-foreground">Top partners</p>
              <Table>
                <thead>
                  <tr>
                    <th>Supplier</th>
                    <th className="text-right">Units</th>
                    <th className="text-right">Sales</th>
                    <th className="text-right">Payout owed</th>
                    <th className="text-right">Our revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {report.bySupplier.map((s) => (
                    <tr key={s.supplierId ?? s.name}>
                      <td>{s.supplierId ? <Link href={`/admin/suppliers/${s.supplierId}`} className="hover:underline">{s.name}</Link> : s.name}</td>
                      <td className="text-right tabular-nums">{s.units}</td>
                      <td className="text-right tabular-nums">{formatETB(s.sales)}</td>
                      <td className="text-right tabular-nums">{formatETB(s.payout)}</td>
                      <td className="text-right tabular-nums">{formatETB(s.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </Card>

        <Card title="Recent orders" actions={<Link href="/admin/orders" className="text-xs underline">All orders</Link>}>
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">No orders yet.</p>
          ) : (
            <Table>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link href={`/admin/orders/${o.id}`} className="font-medium hover:underline">
                        {o.orderNumber}
                      </Link>
                      <span className="block text-xs text-muted-foreground">{o.customerName}</span>
                    </td>
                    <td className="text-xs text-muted-foreground">{formatDateTime(o.createdAt)}</td>
                    <td>
                      <Pill tone={orderStatusTone(o.status)}>{label(o.status)}</Pill>
                    </td>
                    <td className="text-right tabular-nums">{formatETB(o.totalCents)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <Card title="Low stock" actions={<Link href="/admin/inventory?low=1" className="text-xs underline">Inventory</Link>}>
          {low.length === 0 ? (
            <p className="text-sm text-muted-foreground">No variants are at or below their low-stock threshold.</p>
          ) : (
            <Table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Variant</th>
                  <th className="text-right">Available</th>
                </tr>
              </thead>
              <tbody>
                {low.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <Link href={`/admin/products/${v.productId}#inventory`} className="hover:underline">
                        {v.productName}
                      </Link>
                    </td>
                    <td className="text-xs text-muted-foreground">
                      {v.color} · {v.size}
                    </td>
                    <td className="text-right tabular-nums">
                      <Pill tone={v.stockQuantity - v.reservedQuantity <= 0 ? "red" : "amber"}>{v.stockQuantity - v.reservedQuantity}</Pill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </div>
    </>
  );
}

function SourceBars({ rows, total }: { rows: { label: string; value: number }[]; total: number }) {
  if (total === 0) return <p className="text-sm text-muted-foreground">No sales in this period.</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => {
        const pct = total ? (r.value / total) * 100 : 0;
        return (
          <li key={r.label}>
            <div className="flex justify-between text-sm">
              <span>{r.label}</span>
              <span className="tabular-nums">
                {formatETB(r.value)} <span className="text-xs text-muted-foreground">({pct.toFixed(0)}%)</span>
              </span>
            </div>
            <div className="mt-1 h-2 bg-stone" aria-hidden="true">
              <div className="h-2 bg-ink" style={{ width: `${pct}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
