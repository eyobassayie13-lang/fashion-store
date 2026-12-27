import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import type { Prisma, ProductStatus } from "@/generated/prisma/client";
import { formatETB } from "@/lib/format";
import { AInput, ASelect, Flash, PageHeader, Pill, Table, aBtn, aBtnOutline } from "@/components/admin/ui";
import { Pagination } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Products" };
const PER_PAGE = 30;

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin();
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const q = one("q");
  const status = one("status");
  const source = one("source");
  const page = Math.max(1, Number(one("page")) || 1);

  const where: Prisma.ProductWhereInput = {
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }, { variants: { some: { sku: { contains: q, mode: "insensitive" } } } }] } : {}),
    ...(["DRAFT", "PUBLISHED", "ARCHIVED"].includes(status) ? { status: status as ProductStatus } : { status: { not: "ARCHIVED" } }),
    ...(source === "OWN_LABEL" || source === "PARTNER" ? { source } : {}),
  };
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      select: {
        id: true, name: true, status: true, priceCents: true, source: true, gender: true,
        category: { select: { name: true } },
        supplier: { select: { name: true } },
        images: { select: { url: true }, orderBy: { position: "asc" }, take: 1 },
        variants: { select: { stockQuantity: true, reservedQuantity: true, isActive: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);
  const qs = (p: number) => {
    const params = new URLSearchParams(Object.entries({ q, status, source }).filter(([, v]) => v));
    if (p > 1) params.set("page", String(p));
    return `/admin/products${params.size ? `?${params}` : ""}`;
  };

  return (
    <>
      <PageHeader title="Products" subtitle={`${total} products`} actions={<Link href="/admin/products/new" className={aBtn}>New product</Link>} />
      <Flash sp={sp} />
      <form className="mb-4 flex flex-wrap gap-2">
        <AInput name="q" defaultValue={q} placeholder="Search name, slug or SKU" className="max-w-xs" />
        <ASelect name="status" defaultValue={status} className="max-w-40">
          <option value="">Active (not archived)</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
        </ASelect>
        <ASelect name="source" defaultValue={source} className="max-w-40">
          <option value="">All sources</option>
          <option value="OWN_LABEL">Own label</option>
          <option value="PARTNER">Partner</option>
        </ASelect>
        <button className={aBtnOutline}>Filter</button>
      </form>
      <Table>
        <thead>
          <tr>
            <th className="w-14"></th>
            <th>Product</th>
            <th>Status</th>
            <th>Source</th>
            <th className="text-right">Price</th>
            <th className="text-right">Available</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const avail = p.variants.filter((v) => v.isActive).reduce((n, v) => n + Math.max(0, v.stockQuantity - v.reservedQuantity), 0);
            return (
              <tr key={p.id}>
                <td>
                  <div className="relative h-14 w-11 bg-stone">{p.images[0] && <Image src={p.images[0].url} alt="" fill unoptimized className="object-cover" />}</div>
                </td>
                <td>
                  <Link href={`/admin/products/${p.id}`} className="font-medium hover:underline">
                    {p.name}
                  </Link>
                  <span className="block text-xs text-muted-foreground">
                    {p.category.name} · {p.gender.toLowerCase()}
                  </span>
                </td>
                <td>
                  <Pill tone={p.status === "PUBLISHED" ? "green" : p.status === "ARCHIVED" ? "red" : "neutral"}>{p.status.toLowerCase()}</Pill>
                </td>
                <td className="text-xs">{p.source === "OWN_LABEL" ? "Own label" : `Partner · ${p.supplier?.name ?? "no supplier"}`}</td>
                <td className="text-right tabular-nums">{formatETB(p.priceCents)}</td>
                <td className="text-right tabular-nums">{avail === 0 ? <Pill tone="red">0</Pill> : avail}</td>
              </tr>
            );
          })}
          {products.length === 0 && (
            <tr>
              <td colSpan={6} className="py-10 text-center text-muted-foreground">
                No products match.
              </td>
            </tr>
          )}
        </tbody>
      </Table>
      <Pagination page={page} pageCount={Math.max(1, Math.ceil(total / PER_PAGE))} hrefFor={qs} />
    </>
  );
}
