"use server";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { back, f, isUniqueViolation } from "@/server/admin/form";
import { slugify } from "@/lib/format";
import { randomToken } from "@/lib/tokens";
import { uploadRoot } from "@/server/uploads";
import { MEASUREMENT_FIELDS } from "@/lib/sizes";

const MEASUREMENT_KEYS = MEASUREMENT_FIELDS.map((m) => m.key) as string[];

export async function saveCategory(fd: FormData) {
  await requireAdmin();
  const id = f.str(fd, "id");
  const name = f.str(fd, "name", 80);
  if (name.length < 2) back("/admin/categories", "error", "Enter a category name.");
  const data = {
    name,
    slug: slugify(f.str(fd, "slug", 80) || name),
    description: f.opt(fd, "description", 500),
    sortOrder: f.int(fd, "sortOrder") ?? 0,
    measurementFields: f.all(fd, "measurementFields").filter((k) => MEASUREMENT_KEYS.includes(k)),
  };
  try {
    if (id) await prisma.category.update({ where: { id }, data });
    else await prisma.category.create({ data });
  } catch (e) {
    if (isUniqueViolation(e)) back("/admin/categories", "error", "Another category already uses that slug.");
    throw e;
  }
  revalidatePath("/", "layout");
  back("/admin/categories", "ok", `Category “${name}” saved.`);
}

export async function deleteCategory(fd: FormData) {
  await requireAdmin();
  const id = f.str(fd, "id");
  const count = await prisma.product.count({ where: { categoryId: id } });
  if (count > 0) back("/admin/categories", "error", `This category still has ${count} product(s). Move them first.`);
  await prisma.category.delete({ where: { id } });
  revalidatePath("/", "layout");
  back("/admin/categories", "ok", "Category deleted.");
}

async function saveCollectionImage(file: File | null): Promise<string | null> {
  if (!file || file.size === 0) return null;
  if (file.size > 8 * 1024 * 1024) throw new Error("Image is larger than 8 MB.");
  const buf = Buffer.from(await file.arrayBuffer());
  const ext =
    buf[0] === 0xff && buf[1] === 0xd8 ? ".jpg" : buf[0] === 0x89 && buf[1] === 0x50 ? ".png" : buf.subarray(8, 12).toString("ascii") === "WEBP" ? ".webp" : null;
  if (!ext) throw new Error("Use a JPEG, PNG or WebP image.");
  const dir = path.join(uploadRoot(), "collections");
  await mkdir(dir, { recursive: true });
  const name = `${randomToken(10).toLowerCase().replace(/[^a-z0-9]/g, "")}${ext}`;
  await writeFile(path.join(dir, name), buf);
  return `/media/collections/${name}`;
}

export async function saveCollection(fd: FormData) {
  await requireAdmin();
  const id = f.str(fd, "id");
  const name = f.str(fd, "name", 80);
  if (name.length < 2) back("/admin/collections", "error", "Enter a collection name.");
  let imageUrl: string | null = null;
  try {
    const file = fd.get("image");
    imageUrl = await saveCollectionImage(file instanceof File ? file : null);
  } catch (e) {
    back("/admin/collections", "error", (e as Error).message);
  }
  const data = {
    name,
    slug: slugify(f.str(fd, "slug", 80) || name),
    description: f.opt(fd, "description", 500),
    sortOrder: f.int(fd, "sortOrder") ?? 0,
    isFeatured: f.bool(fd, "isFeatured"),
    isActive: f.bool(fd, "isActive"),
    ...(imageUrl ? { imageUrl } : {}),
  };
  try {
    if (id) await prisma.collection.update({ where: { id }, data });
    else await prisma.collection.create({ data });
  } catch (e) {
    if (isUniqueViolation(e)) back("/admin/collections", "error", "Another collection already uses that slug.");
    throw e;
  }
  revalidatePath("/", "layout");
  back("/admin/collections", "ok", `Collection “${name}” saved.`);
}

export async function deleteCollection(fd: FormData) {
  await requireAdmin();
  await prisma.collection.delete({ where: { id: f.str(fd, "id") } });
  revalidatePath("/", "layout");
  back("/admin/collections", "ok", "Collection deleted. Products were not affected.");
}
