import { prisma } from "@/lib/db";
import { randomToken } from "@/lib/tokens";
import type { CheckoutInput } from "@/lib/validation";

if (!process.env.DATABASE_URL?.includes("_test")) {
  throw new Error("Integration tests must run against a *_test database.");
}

export async function resetDb() {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  // DELETE (not TRUNCATE): truncating ~35 tables rewrites and fsyncs files, which takes
  // over 10 s on slow disks. FK triggers are suspended for this transaction only.
  // Table names come from pg_tables, not from user input.
  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SET LOCAL session_replication_role = replica");
    for (const t of tables) await tx.$executeRawUnsafe(`DELETE FROM "${t.tablename}"`);
  });
}

export async function seedBasics(opts: { stock?: number; price?: number; partner?: boolean } = {}) {
  const category = await prisma.category.create({ data: { name: "Shirts", slug: "shirts" } });
  const zone = await prisma.deliveryZone.create({ data: { city: "Addis Ababa", name: "Bole", feeCents: 15_000, freeThresholdCents: 500_000, estimate: "1–2 days" } });
  await prisma.storeSettings.create({ data: { id: "store" } });
  let sourcing = {};
  if (opts.partner) {
    const supplier = await prisma.supplier.create({ data: { name: "Test Partner", type: "LOCAL" } });
    const agreement = await prisma.supplierAgreement.create({
      data: { supplierId: supplier.id, name: "Test", type: "CONSIGNMENT", commissionBps: 3000, effectiveFrom: new Date("2026-01-01") },
    });
    sourcing = { source: "PARTNER", supplierId: supplier.id, agreementId: agreement.id };
  }
  const product = await prisma.product.create({
    data: {
      name: "Test Shirt",
      slug: `test-shirt-${randomToken(4)}`,
      gender: "MEN",
      categoryId: category.id,
      status: "PUBLISHED",
      priceCents: opts.price ?? 200_000,
      source: "OWN_LABEL",
      ...sourcing,
    },
  });
  const variant = await prisma.productVariant.create({
    data: { productId: product.id, sku: `SKU-${randomToken(4)}`, size: "M", color: "Ivory", stockQuantity: opts.stock ?? 10 },
  });
  return { category, zone, product, variant };
}

export async function cartWith(variantId: string, quantity: number, discountCode?: string) {
  return prisma.cart.create({ data: { tokenHash: randomToken(16), discountCode, items: { create: { variantId, quantity } } } });
}

export function checkout(zoneId: string, over: Partial<CheckoutInput> = {}): CheckoutInput {
  return {
    idempotencyKey: randomToken(16),
    customerName: "Test Customer",
    phone: `+2519${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`,
    email: null,
    deliveryZoneId: zoneId,
    addressLine: "Near the test landmark",
    deliveryInstructions: null,
    customerNotes: null,
    paymentMethod: "CASH_ON_DELIVERY",
    ...over,
  } as CheckoutInput;
}
