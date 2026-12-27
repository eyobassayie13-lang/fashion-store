import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import type { Prisma } from "@/generated/prisma/client";
import { lowStock } from "@/server/admin/reports";
import { formatDateTime } from "@/lib/format";
import { adjustStock } from "../actions/products";
import { AInput, Card, Flash, PageHeader, Pill, Table, aBtnOutline, aInput } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Inventory" };

export default async function InventoryPage({ searchParams }: PageProps<"/admin/inventory">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const lowOnly = sp.low === "1";
  const where: Prisma.ProductVariantWhereInput = {
    product: { status: { not: "ARCHIVED" } },
    ...(q ? { OR: [{ sku: { contains: q, mode: "insensitive" } }, { product: { name: { contains: q, mode: "insensitive" } } }] } : {}),
  };
  const [variants, low, movements] = await Promise.all([
    lowOnly ? Promise.resolve(null) : prisma.productVariant.findMany({ where, include: { product: { select: { id: true, name: true } } }, orderBy: [{ product: { name: "asc" } }, { color: "asc" }, { size: "asc" }], take: 200 }),
    lowOnly ? lowStock(200) : Promise.resolve(null),
    prisma.inventoryMovement.findMany({ orderBy: { createdAt: "desc" }, take: 30, include: { variant: { select: { sku: true, product: { select: { name: true } } } } } }),
  ]);
  const rows = (variants ?? []).map((v) => ({ id: v.id, sku: v.sku, size: v.size, color: v.color, stockQuantity: v.stockQuantity, reservedQuantity: v.reservedQuantity, lowStockThreshold: v.lowStockThreshold, productId: v.product.id, productName: v.product.name, isActive: v.isActive }));
  const list = low ? low.map((l) => ({ ...l, isActive: true })) : rows;

  return (
    <>
      <PageHeader title="Inventory" subtitle="Available = stock − reserved. Reserved units belong to placed orders that have not been dispatched yet." />
      <Flash sp={sp} />
      <form className="mb-4 flex flex-wrap gap-2">
        <AInput name="q" defaultValue={q} placeholder="SKU or product" className="max-w-xs" />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="low" value="1" defaultChecked={lowOnly} className="accent-ink" /> Low stock only
        </label>
        <button className={aBtnOutline}>Filter</button>
      </form>
      <Table>
        <thead>
          <tr>
            <th>Product</th>
            <th>SKU</th>
            <th>Variant</th>
            <th className="text-right">Stock</th>
            <th className="text-right">Reserved</th>
            <th className="text-right">Available</th>
            <th>Adjust</th>
          </tr>
        </thead>
        <tbody>
          {list.map((v) => {
            const avail = v.stockQuantity - v.reservedQuantity;
            return (
              <tr key={v.id} className={v.isActive ? "" : "opacity-60"}>
                <td>
                  <Link href={`/admin/products/${v.productId}#inventory`} className="hover:underline">
                    {v.productName}
                  </Link>
                </td>
                <td className="font-mono text-xs">{v.sku}</td>
                <td className="text-xs">
                  {v.color} · {v.size}
                </td>
                <td className="text-right tabular-nums">{v.stockQuantity}</td>
                <td className="text-right tabular-nums">{v.reservedQuantity}</td>
                <td className="text-right">
                  <Pill tone={avail <= 0 ? "red" : avail <= v.lowStockThreshold ? "amber" : "green"}>{avail}</Pill>
                </td>
                <td>
                  <form action={adjustStock} className="flex items-center gap-1.5">
                    <input type="hidden" name="variantId" value={v.id} />
                    <input type="hidden" name="returnTo" value={`/admin/inventory${lowOnly ? "?low=1" : q ? `?q=${encodeURIComponent(q)}` : ""}`} />
                    <select name="mode" aria-label="Adjustment type" className={`${aInput} h-7 w-28 text-xs`}>
                      <option value="restock">Receive +</option>
                      <option value="set">Count =</option>
                      <option value="damage">Damaged −</option>
                    </select>
                    <input name="quantity" type="number" min={0} required aria-label="Quantity" className={`${aInput} h-7 w-16 text-xs`} />
                    <input name="note" placeholder="Note" aria-label="Note" className={`${aInput} h-7 w-28 text-xs`} />
                    <button className="text-xs underline">Apply</button>
                  </form>
                </td>
              </tr>
            );
          })}
          {list.length === 0 && (
            <tr>
              <td colSpan={7} className="py-8 text-center text-muted-foreground">
                Nothing to show.
              </td>
            </tr>
          )}
        </tbody>
      </Table>
      <div className="mt-6">
        <Card title="Latest stock movements">
          <Table>
            <thead>
              <tr>
                <th>When</th>
                <th>Item</th>
                <th>Reason</th>
                <th className="text-right">Stock Δ</th>
                <th className="text-right">Reserved Δ</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="whitespace-nowrap text-xs">{formatDateTime(m.createdAt)}</td>
                  <td className="text-xs">
                    {m.variant.product.name} <span className="font-mono text-muted-foreground">{m.variant.sku}</span>
                  </td>
                  <td className="text-xs">{m.reason.toLowerCase()}</td>
                  <td className="text-right tabular-nums">{m.stockDelta}</td>
                  <td className="text-right tabular-nums">{m.reservedDelta}</td>
                  <td className="text-xs text-muted-foreground">{m.note}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
    </>
  );
}
