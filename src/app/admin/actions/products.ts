"use server";

import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { back, f, isUniqueViolation } from "@/server/admin/form";
import { problemsFor } from "@/server/admin/products";
import { addStock, InventoryError, setStockLevel } from "@/server/inventory";
import { randomToken } from "@/lib/tokens";
import { uploadRoot } from "@/server/uploads";
import { slugify } from "@/lib/format";
import { MEASUREMENT_FIELDS } from "@/lib/sizes";
import type { Gender, ProductSource } from "@/generated/prisma/client";

const GENDERS: Gender[] = ["MEN", "WOMEN", "UNISEX"];
const SOURCES: ProductSource[] = ["OWN_LABEL", "PARTNER"];

function refresh(productId: string, slug?: string) {
  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/", "layout");
  if (slug) revalidatePath(`/products/${slug}`);
}

function readDetails(fd: FormData) {
  const gender = f.str(fd, "gender") as Gender;
  const source = f.str(fd, "source") as ProductSource;
  const priceCents = f.birr(fd, "price");
  const name = f.str(fd, "name", 160);
  const errors: string[] = [];
  if (name.length < 2) errors.push("Enter a product name.");
  if (!GENDERS.includes(gender)) errors.push("Choose who the product is for.");
  if (!SOURCES.includes(source)) errors.push("Choose the product source.");
  if (priceCents == null || priceCents < 0) errors.push("Enter a valid price in birr.");
  const categoryId = f.str(fd, "categoryId");
  if (!categoryId) errors.push("Choose a category.");
  return {
    errors,
    data: {
      name,
      slug: slugify(f.str(fd, "slug", 160) || name),
      description: f.str(fd, "description", 5000),
      gender,
      categoryId,
      priceCents: priceCents ?? 0,
      material: f.opt(fd, "material", 300),
      careInstructions: f.opt(fd, "careInstructions", 1000),
      fitDescription: f.opt(fd, "fitDescription", 500),
      isFeatured: f.bool(fd, "isFeatured"),
      isNewArrival: f.bool(fd, "isNewArrival"),
      isStatement: f.bool(fd, "isStatement"),
      seoTitle: f.opt(fd, "seoTitle", 70),
      seoDescription: f.opt(fd, "seoDescription", 170),
      source,
      supplierId: source === "PARTNER" ? f.opt(fd, "supplierId") : null,
      agreementId: source === "PARTNER" ? f.opt(fd, "agreementId") : null,
      unitCostCents: f.birr(fd, "unitCost"),
      internalNotes: f.opt(fd, "internalNotes", 2000),
    },
  };
}

async function checkSourcing(d: { source: ProductSource; supplierId: string | null; agreementId: string | null }): Promise<string | null> {
  if (d.source !== "PARTNER") return null;
  if (d.agreementId) {
    const a = await prisma.supplierAgreement.findUnique({ where: { id: d.agreementId }, select: { supplierId: true } });
    if (!a) return "That agreement no longer exists.";
    if (d.supplierId && a.supplierId !== d.supplierId) return "The selected agreement belongs to a different supplier.";
  }
  return null;
}

export async function createProduct(fd: FormData) {
  await requireAdmin();
  const { errors, data } = readDetails(fd);
  const sourcingError = await checkSourcing(data);
  if (sourcingError) errors.push(sourcingError);
  if (errors.length) back("/admin/products/new", "error", errors.join(" "));
  let id: string;
  try {
    const p = await prisma.product.create({ data: { ...data, status: "DRAFT" } });
    id = p.id;
  } catch (e) {
    if (isUniqueViolation(e)) back("/admin/products/new", "error", "Another product already uses that URL slug.");
    throw e;
  }
  redirect(`/admin/products/${id}?ok=${encodeURIComponent("Draft created. Add images and variants, then publish.")}`);
}

export async function updateProduct(fd: FormData) {
  await requireAdmin();
  const id = f.str(fd, "id");
  const { errors, data } = readDetails(fd);
  const sourcingError = await checkSourcing(data);
  if (sourcingError) errors.push(sourcingError);
  const url = `/admin/products/${id}`;
  if (errors.length) back(url, "error", errors.join(" "));
  const current = await prisma.product.findUnique({ where: { id }, select: { status: true } });
  if (!current) back("/admin/products", "error", "Product not found.");
  try {
    await prisma.product.update({ where: { id }, data });
  } catch (e) {
    if (isUniqueViolation(e)) back(url, "error", "Another product already uses that URL slug.");
    throw e;
  }
  // A published product must stay publishable after edits.
  if (current.status === "PUBLISHED") {
    const problems = await problemsFor(id);
    if (problems.length) {
      await prisma.product.update({ where: { id }, data: { status: "DRAFT" } });
      refresh(id, data.slug);
      back(url, "error", `Saved, but moved back to draft: ${problems.join(" ")}`);
    }
  }
  refresh(id, data.slug);
  back(url, "ok", "Product saved.");
}

export async function setProductStatus(fd: FormData) {
  await requireAdmin();
  const id = f.str(fd, "id");
  const to = f.str(fd, "status");
  const url = `/admin/products/${id}`;
  const p = await prisma.product.findUnique({ where: { id }, select: { slug: true, publishedAt: true } });
  if (!p) back("/admin/products", "error", "Product not found.");
  if (to === "PUBLISHED") {
    const problems = await problemsFor(id);
    if (problems.length) back(url, "error", `Cannot publish yet: ${problems.join(" ")}`);
    await prisma.product.update({ where: { id }, data: { status: "PUBLISHED", publishedAt: p.publishedAt ?? new Date() } });
  } else if (to === "DRAFT" || to === "ARCHIVED") {
    await prisma.product.update({ where: { id }, data: { status: to } });
    if (to === "ARCHIVED") {
      // Archived products leave carts; orders keep their snapshots.
      await prisma.cartItem.deleteMany({ where: { variant: { productId: id } } });
    }
  } else back(url, "error", "Unknown status.");
  refresh(id, p.slug);
  back(url, "ok", to === "PUBLISHED" ? "Published: the product is now visible in the shop." : to === "ARCHIVED" ? "Archived." : "Unpublished: moved back to draft.");
}

// ── Images ────────────────────────────────────────────────────────────────

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

function sniffImage(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return ".jpg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return ".png";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return ".webp";
  if (buf.subarray(4, 12).toString("ascii") === "ftypavif") return ".avif";
  return null;
}


export async function uploadImages(fd: FormData) {
  await requireAdmin();
  const id = f.str(fd, "id");
  const url = `/admin/products/${id}`;
  const alt = f.str(fd, "alt", 200);
  const files = fd.getAll("images").filter((v): v is File => typeof v === "object" && v !== null && "arrayBuffer" in v && v.size > 0);
  if (files.length === 0) back(url, "error", "Choose at least one image.");
  const product = await prisma.product.findUnique({ where: { id }, select: { slug: true, _count: { select: { images: true } } } });
  if (!product) back("/admin/products", "error", "Product not found.");

  const dir = path.join(uploadRoot(), "products");
  await mkdir(dir, { recursive: true });
  let position = product._count.images;
  const saved: string[] = [];
  for (const file of files.slice(0, 12)) {
    if (file.size > MAX_IMAGE_BYTES) back(url, "error", `${file.name} is larger than 8 MB.`);
    const buf = Buffer.from(await file.arrayBuffer());
    const ext = sniffImage(buf);
    if (!ext) back(url, "error", `${file.name} is not a JPEG, PNG, WebP or AVIF image.`);
    const name = `${product.slug.slice(0, 40)}-${randomToken(8).toLowerCase().replace(/[^a-z0-9]/g, "")}${ext}`;
    await writeFile(path.join(dir, name), buf);
    saved.push(name);
    await prisma.productImage.create({ data: { productId: id, url: `/media/products/${name}`, alt, position: position++ } });
  }
  refresh(id, product.slug);
  back(url, "ok", `${saved.length} image(s) uploaded.`);
}

export async function updateImage(fd: FormData) {
  await requireAdmin();
  const imageId = f.str(fd, "imageId");
  const img = await prisma.productImage.findUnique({ where: { id: imageId }, include: { product: { select: { id: true, slug: true } } } });
  if (!img) back("/admin/products", "error", "Image not found.");
  const url = `/admin/products/${img.productId}`;
  const op = f.str(fd, "op");

  if (op === "delete") {
    await prisma.productImage.delete({ where: { id: imageId } });
    if (img.url.startsWith("/media/products/")) {
      const file = path.join(uploadRoot(), "products", path.basename(img.url));
      await unlink(file).catch(() => undefined);
    }
    const count = await prisma.productImage.count({ where: { productId: img.productId } });
    const status = await prisma.product.findUnique({ where: { id: img.productId }, select: { status: true } });
    if (count === 0 && status?.status === "PUBLISHED") {
      await prisma.product.update({ where: { id: img.productId }, data: { status: "DRAFT" } });
      refresh(img.productId, img.product.slug);
      back(url, "error", "Image removed. The product had no images left, so it was moved back to draft.");
    }
  } else if (op === "first") {
    const images = await prisma.productImage.findMany({ where: { productId: img.productId }, orderBy: { position: "asc" } });
    const ordered = [img, ...images.filter((i) => i.id !== img.id)];
    await prisma.$transaction(ordered.map((i, n) => prisma.productImage.update({ where: { id: i.id }, data: { position: n } })));
  } else if (op === "alt") {
    await prisma.productImage.update({ where: { id: imageId }, data: { alt: f.str(fd, "alt", 200) } });
  }
  refresh(img.productId, img.product.slug);
  back(url, "ok", "Images updated.");
}

// ── Variants & inventory ─────────────────────────────────────────────────────

export async function addVariant(fd: FormData) {
  const admin = await requireAdmin();
  const productId = f.str(fd, "id");
  const url = `/admin/products/${productId}#inventory`;
  const size = f.str(fd, "size", 20);
  const color = f.str(fd, "color", 40);
  const colorHex = f.opt(fd, "colorHex", 7);
  const initial = f.int(fd, "stock") ?? 0;
  const threshold = f.int(fd, "lowStockThreshold") ?? 2;
  if (!size || !color) back(url, "error", "Enter both a size and a colour.");
  if (initial < 0 || threshold < 0) back(url, "error", "Stock and threshold cannot be negative.");
  if (colorHex && !/^#[0-9a-fA-F]{6}$/.test(colorHex)) back(url, "error", "Colour swatch must look like #1a2b3c.");
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { slug: true } });
  if (!product) back("/admin/products", "error", "Product not found.");
  const sku = (f.str(fd, "sku", 60) || `${product.slug.slice(0, 24)}-${color}-${size}`).toUpperCase().replace(/[^A-Z0-9-]+/g, "-");
  try {
    await prisma.$transaction(async (tx) => {
      const v = await tx.productVariant.create({ data: { productId, size, color, colorHex, sku, lowStockThreshold: threshold } });
      if (initial > 0) await addStock(tx, v.id, initial, "INITIAL", { actorId: admin.id, note: "Opening stock" });
    });
  } catch (e) {
    if (isUniqueViolation(e)) back(url, "error", "That size and colour already exists, or the SKU is already used.");
    throw e;
  }
  refresh(productId, product.slug);
  back(url, "ok", `Variant ${color} / ${size} added.`);
}

export async function updateVariant(fd: FormData) {
  await requireAdmin();
  const variantId = f.str(fd, "variantId");
  const v = await prisma.productVariant.findUnique({ where: { id: variantId }, include: { product: { select: { id: true, slug: true, status: true } } } });
  if (!v) back("/admin/products", "error", "Variant not found.");
  const url = `/admin/products/${v.productId}#inventory`;
  const threshold = f.int(fd, "lowStockThreshold");
  const colorHex = f.opt(fd, "colorHex", 7);
  if (threshold == null || threshold < 0) back(url, "error", "Low-stock threshold must be zero or more.");
  if (colorHex && !/^#[0-9a-fA-F]{6}$/.test(colorHex)) back(url, "error", "Colour swatch must look like #1a2b3c.");
  const isActive = f.bool(fd, "isActive");
  await prisma.productVariant.update({ where: { id: variantId }, data: { lowStockThreshold: threshold, colorHex, isActive } });
  if (!isActive && v.product.status === "PUBLISHED") {
    const active = await prisma.productVariant.count({ where: { productId: v.productId, isActive: true } });
    if (active === 0) await prisma.product.update({ where: { id: v.productId }, data: { status: "DRAFT" } });
  }
  refresh(v.productId, v.product.slug);
  back(url, "ok", "Variant updated.");
}

export async function adjustStock(fd: FormData) {
  const admin = await requireAdmin();
  const variantId = f.str(fd, "variantId");
  const v = await prisma.productVariant.findUnique({ where: { id: variantId }, include: { product: { select: { id: true, slug: true } } } });
  if (!v) back("/admin/inventory", "error", "Variant not found.");
  const returnTo = f.str(fd, "returnTo") || `/admin/products/${v.productId}#inventory`;
  const safeReturn = returnTo.startsWith("/admin/") ? returnTo : `/admin/products/${v.productId}`;
  const mode = f.str(fd, "mode");
  const qty = f.int(fd, "quantity");
  const note = f.opt(fd, "note", 300);
  if (qty == null) back(safeReturn, "error", "Enter a whole number.");
  try {
    await prisma.$transaction(async (tx) => {
      if (mode === "restock") await addStock(tx, variantId, qty, "RESTOCK", { note, actorId: admin.id });
      else if (mode === "set") await setStockLevel(tx, variantId, qty, "ADJUSTMENT", { note: note ?? "Stock count", actorId: admin.id });
      else if (mode === "damage") {
        const cur = await tx.productVariant.findUniqueOrThrow({ where: { id: variantId }, select: { stockQuantity: true } });
        await setStockLevel(tx, variantId, cur.stockQuantity - qty, "DAMAGE", { note: note ?? "Damaged / unsellable", actorId: admin.id });
      } else throw new InventoryError("Unknown adjustment.");
    });
  } catch (e) {
    if (e instanceof InventoryError) back(safeReturn, "error", e.message);
    if (isCheckViolation(e)) back(safeReturn, "error", "That change would leave stock below the units reserved for open orders.");
    throw e;
  }
  refresh(v.productId, v.product.slug);
  revalidatePath("/admin/inventory");
  back(safeReturn, "ok", `Stock updated for ${v.sku}.`);
}

function isCheckViolation(e: unknown) {
  return typeof e === "object" && e !== null && String((e as { message?: string }).message ?? "").includes("violates check constraint");
}

// ── Measurements ───────────────────────────────────────────────────────────

export async function saveMeasurements(fd: FormData) {
  await requireAdmin();
  const productId = f.str(fd, "id");
  const url = `/admin/products/${productId}#measurements`;
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { slug: true } });
  if (!product) back("/admin/products", "error", "Product not found.");
  const sizes = f.all(fd, "size");
  const ops = [];
  for (const size of sizes) {
    const values: Record<string, number | null> = {};
    let any = false;
    for (const m of MEASUREMENT_FIELDS) {
      const raw = f.str(fd, `${size}:${m.key}`, 10);
      if (raw === "") {
        values[m.column] = null;
        continue;
      }
      const n = Number(raw);
      if (!Number.isFinite(n) || n <= 0 || n > 400) back(url, "error", `${m.label} for size ${size} must be a positive number of centimetres.`);
      values[m.column] = Math.round(n * 10) / 10;
      any = true;
    }
    if (any) {
      ops.push(
        prisma.sizeMeasurement.upsert({
          where: { productId_size: { productId, size } },
          create: { productId, size, ...values },
          update: values,
        }),
      );
    } else {
      ops.push(prisma.sizeMeasurement.deleteMany({ where: { productId, size } }));
    }
  }
  await prisma.$transaction(ops);
  refresh(productId, product.slug);
  back(url, "ok", "Measurements saved.");
}

// ── Collections & relations ─────────────────────────────────────────────────

export async function saveCollections(fd: FormData) {
  await requireAdmin();
  const productId = f.str(fd, "id");
  const ids = f.all(fd, "collectionId");
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { slug: true } });
  if (!product) back("/admin/products", "error", "Product not found.");
  await prisma.$transaction([
    prisma.productCollection.deleteMany({ where: { productId, collectionId: { notIn: ids } } }),
    ...ids.map((collectionId) =>
      prisma.productCollection.upsert({
        where: { productId_collectionId: { productId, collectionId } },
        create: { productId, collectionId },
        update: {},
      }),
    ),
  ]);
  refresh(productId, product.slug);
  back(`/admin/products/${productId}#merchandising`, "ok", "Collections saved.");
}

export async function addRelation(fd: FormData) {
  await requireAdmin();
  const productId = f.str(fd, "id");
  const kind = f.str(fd, "kind") === "OUTFIT" ? "OUTFIT" : "RELATED";
  const url = `/admin/products/${productId}#merchandising`;
  const ref = f.str(fd, "related", 200);
  if (!ref) back(url, "error", "Choose a product.");
  const related = await prisma.product.findFirst({ where: { OR: [{ id: ref }, { slug: ref }], NOT: { id: productId } }, select: { id: true } });
  if (!related) back(url, "error", "Product not found (use the slug from its URL).");
  const count = await prisma.productRelation.count({ where: { productId, kind } });
  try {
    await prisma.productRelation.create({ data: { productId, relatedId: related.id, kind, position: count } });
  } catch (e) {
    if (isUniqueViolation(e)) back(url, "error", "Already linked.");
    throw e;
  }
  const p = await prisma.product.findUnique({ where: { id: productId }, select: { slug: true } });
  refresh(productId, p?.slug);
  back(url, "ok", kind === "OUTFIT" ? "Added to the outfit." : "Related product added.");
}

export async function removeRelation(fd: FormData) {
  await requireAdmin();
  const relationId = f.str(fd, "relationId");
  const rel = await prisma.productRelation.findUnique({ where: { id: relationId }, include: { product: { select: { slug: true } } } });
  if (!rel) back("/admin/products", "error", "Link not found.");
  await prisma.productRelation.delete({ where: { id: relationId } });
  refresh(rel.productId, rel.product.slug);
  back(`/admin/products/${rel.productId}#merchandising`, "ok", "Link removed.");
}
