/**
 * Development seed. Safe to run repeatedly (upserts by unique keys).
 *
 * EVERYTHING here except the admin account is SAMPLE DATA:
 * a fictional demonstration catalogue (prisma/demo-catalogue.ts, visible only with DEMO_MODE=true),
 * demo suppliers, placeholder delivery fees and placeholder policy text.
 * Replace it with real business data before launch.
 *
 *   pnpm db:seed
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { normalizePhone } from "../src/lib/phone";
import { DEMO_COLLECTIONS, DEMO_OUTFITS, DEMO_PRODUCTS, DEMO_SUPPLIERS } from "./demo-catalogue";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const birr = (n: number) => Math.round(n * 100);

async function admin() {
  const phone = normalizePhone(process.env.ADMIN_PHONE || "");
  const password = process.env.ADMIN_PASSWORD || "";
  if (!phone || password.length < 8) {
    console.warn("! ADMIN_PHONE / ADMIN_PASSWORD not set (password needs 8+ characters): skipping admin account.");
    return;
  }
  if (process.env.NODE_ENV === "production" && password === "change-me-please") {
    throw new Error("Refusing to create an admin with the example password in production.");
  }
  await prisma.user.upsert({
    where: { phone },
    create: { phone, name: process.env.ADMIN_NAME || "Store Admin", passwordHash: await hashPassword(password), role: "ADMIN" },
    update: { role: "ADMIN", isActive: true },
  });
  console.log(`✓ admin account ${phone}`);
}

async function settingsAndZones() {
  await prisma.storeSettings.upsert({ where: { id: "store" }, create: { id: "store" }, update: {} });
  // PLACEHOLDER fees and estimates: set real values in Admin → Delivery zones.
  const zones: [string, number, string][] = [
    ["Bole", 150, "Same or next working day"],
    ["Kirkos", 150, "Same or next working day"],
    ["Yeka", 150, "1–2 working days"],
    ["Arada", 150, "1–2 working days"],
    ["Lideta", 150, "1–2 working days"],
    ["Addis Ketema", 150, "1–2 working days"],
    ["Gulele", 180, "1–2 working days"],
    ["Kolfe Keranio", 180, "1–2 working days"],
    ["Nifas Silk-Lafto", 180, "1–2 working days"],
    ["Lemi Kura", 200, "2–3 working days"],
    ["Akaky Kaliti", 200, "2–3 working days"],
  ];
  for (const [i, [name, fee, estimate]] of zones.entries()) {
    await prisma.deliveryZone.upsert({
      where: { city_name: { city: "Addis Ababa", name } },
      create: { city: "Addis Ababa", name, feeCents: birr(fee), freeThresholdCents: birr(5000), estimate, sortOrder: i },
      update: {},
    });
  }
  console.log(`✓ settings and ${zones.length} delivery zones (placeholder fees)`);
}

const NOTE = "**Placeholder text.** Replace this page with your own wording before launch. Legal pages should be reviewed by a qualified professional.";

const ABOUT_BODY = `${NOTE}\n\n## A considered wardrobe\n\nWe are building a small, carefully chosen fashion store for Addis Ababa: tailoring, knitwear and leather goods for women and men, selected for their cloth, their cut and how they wear over time.\n\n## How we choose\n\n- Every piece is inspected before it is listed.\n- Garments are measured and photographed, so sizes and colours are described honestly.\n- The range stays small, so the pieces work together.\n\n## Where things stand\n\nThe store is not open yet. While it is in demonstration mode, the products shown are fictional concept pieces illustrated with licensed photography, and they cannot be bought. [About this demo](/demo)`;
// Text this seed used to write for the About page; replaced only if it was never edited.
const OLD_ABOUT_MARKER = "carefully chosen pieces from partner makers";

async function pages() {
  const pages: Record<string, [string, string]> = {
    about: [
      "About us",
      ABOUT_BODY,
    ],
    contact: [
      "Contact",
      `${NOTE}\n\n## Get in touch\n\nCall or message us about orders, sizing or delivery. Add your phone number, email, Telegram and opening hours here.\n\n## Your order\n\nHave your order number ready. You can find it in your confirmation and in [My orders](/account/orders).`,
    ],
    shipping: [
      "Delivery information",
      `${NOTE}\n\n## Where we deliver\n\nWe currently deliver within Addis Ababa. Choose your sub-city at checkout to see the delivery fee and estimated timing before you place your order.\n\n## Paying on delivery\n\nWhen pay on delivery is available, please have the exact total ready in cash or via mobile money. Our courier will call you before arriving.\n\n## Delivery times\n\nEstimates are shown at checkout. Describe how delivery works in practice here: confirmation calls, delivery hours and what happens if nobody is available.`,
    ],
    returns: [
      "Returns & exchanges",
      `${NOTE}\n\n## Exchanges\n\nDescribe your exchange policy here, including the number of days after delivery, the condition items must be in and how the exchange is collected or dropped off.\n\n## Returns\n\nDescribe when returns for a refund are accepted and how refunds are paid (for example telebirr or bank transfer) and how long they take.\n\n## How to request\n\nSigned-in customers can request a return or exchange from [My orders](/account/orders) after the order is delivered.`,
    ],
    privacy: [
      "Privacy policy",
      `${NOTE}\n\n## What we collect\n\nDescribe the information you collect (name, phone number, delivery address, optional email, order history) and why.\n\n## How it is used and shared\n\nDescribe how data is used for delivery, payment and customer service, and which service providers receive it.\n\n## Your choices\n\nDescribe how customers can access, correct or delete their information.`,
    ],
    terms: [
      "Terms & conditions",
      `${NOTE}\n\n## Orders\n\nDescribe how orders are accepted, confirmed and cancelled.\n\n## Prices and payment\n\nDescribe prices (in Ethiopian birr), taxes, delivery fees and accepted payment methods.\n\n## Contact\n\nAdd the registered business name, address and contact details.`,
    ],
  };
  for (const [slug, [title, body]] of Object.entries(pages)) {
    await prisma.contentPage.upsert({ where: { slug }, create: { slug, title, body }, update: {} });
  }
  await prisma.contentPage.updateMany({ where: { slug: "about", body: { contains: OLD_ABOUT_MARKER } }, data: { body: ABOUT_BODY } });
  console.log("✓ information pages (placeholder text)");
}

const CATEGORIES: [string, string, string[], string | null][] = [
  ["Coats", "coats", ["chest", "shoulder", "length", "sleeve"], "Coats in wool and cashmere blends, cut to layer over tailoring and knitwear."],
  ["Suits", "suits", ["chest", "shoulder", "waist", "inseam"], "Two-piece suits in fine wool."],
  ["Blazers & jackets", "jackets", ["chest", "shoulder", "length", "sleeve"], "Soft and sharp tailoring."],
  ["Shirts & blouses", "shirts", ["chest", "shoulder", "length", "sleeve"], null],
  ["T-shirts & polos", "t-shirts", ["chest", "shoulder", "length"], null],
  ["Hoodies", "hoodies", ["chest", "length", "sleeve"], "Heavy brushed fleece, cut roomy."],
  ["Tops", "tops", ["chest", "length"], null],
  ["Knitwear", "knitwear", ["chest", "length", "sleeve"], "Fine knits in wool, merino and cashmere blends."],
  ["Trousers", "trousers", ["waist", "hip", "inseam", "length"], null],
  ["Jeans", "jeans", ["waist", "hip", "inseam", "length"], null],
  ["Shorts", "shorts", ["waist", "hip", "length"], null],
  ["Dresses", "dresses", ["chest", "waist", "hip", "length"], null],
  ["Skirts", "skirts", ["waist", "hip", "length"], null],
  ["Bags", "bags", [], "Structured leather bags and totes."],
  ["Shoes", "shoes", [], "Sneakers, loafers and heels."],
  ["Belts & watches", "accessories", [], "The finishing pieces."],
];

const SIZE_STEP: Record<string, number> = { chestCm: 4, waistCm: 4, hipCm: 4, shoulderCm: 1.5, lengthCm: 1.5, sleeveCm: 1, inseamCm: 0 };

async function catalogue() {
  const cats = new Map<string, string>();
  for (const [i, [name, slug, fields, description]] of CATEGORIES.entries()) {
    const c = await prisma.category.upsert({
      where: { slug },
      create: { name, slug, measurementFields: fields, sortOrder: i, description },
      update: { name, measurementFields: fields, sortOrder: i, description },
    });
    cats.set(slug, c.id);
  }

  // Retire the earlier development placeholders (kept, not deleted, so past orders still resolve).
  const retired = await prisma.product.updateMany({ where: { internalNotes: "Sample data.", status: { not: "ARCHIVED" } }, data: { status: "ARCHIVED" } });
  await prisma.collection.updateMany({ where: { slug: { in: ["the-linen-edit", "workwear-essentials", "occasion"] } }, data: { isActive: false, isFeatured: false } });
  await prisma.supplier.updateMany({ where: { name: { startsWith: "Sample " } }, data: { isActive: false } });

  const collections = new Map<string, string>();
  for (const [i, c] of DEMO_COLLECTIONS.entries()) {
    const row = await prisma.collection.upsert({
      where: { slug: c.slug },
      create: { ...c, isFeatured: true, isActive: true, sortOrder: i },
      update: { name: c.name, description: c.description, imageUrl: c.imageUrl, isActive: true, isFeatured: true, sortOrder: i },
    });
    collections.set(c.slug, row.id);
  }

  // Fictional demo partners, so the admin can demonstrate consignment, commission and wholesale.
  const suppliers = new Map<string, { id: string; agreementId: string }>();
  for (const [key, s] of Object.entries(DEMO_SUPPLIERS)) {
    const supplier =
      (await prisma.supplier.findFirst({ where: { name: s.name } })) ??
      (await prisma.supplier.create({
        data: { name: s.name, type: s.type, city: s.type === "LOCAL" ? "Addis Ababa" : null, notes: "DEMO SUPPLIER for demonstrations. Not a real business." },
      }));
    const agreement =
      (await prisma.supplierAgreement.findFirst({ where: { supplierId: supplier.id, name: s.agreement.name } })) ??
      (await prisma.supplierAgreement.create({
        data: { supplierId: supplier.id, ...s.agreement, status: "ACTIVE", effectiveFrom: new Date("2026-01-01T00:00:00+03:00"), settlementRule: "Demo: settle weekly for delivered orders", notes: "Demo agreement." },
      }));
    suppliers.set(key, { id: supplier.id, agreementId: agreement.id });
  }

  const ids = new Map<string, string>();
  let created = 0;
  for (const [index, p] of DEMO_PRODUCTS.entries()) {
    const partner = p.source === "PARTNER" ? suppliers.get(p.supplier!) : undefined;
    const wholesale = p.supplier === "imports";
    const data: Prisma.ProductUncheckedCreateInput = {
      slug: p.slug,
      name: p.name,
      description: p.description,
      gender: p.gender,
      categoryId: cats.get(p.category)!,
      status: "PUBLISHED",
      isSample: true,
      priceCents: birr(p.price),
      material: p.material,
      careInstructions: p.care,
      fitDescription: p.fit,
      isNewArrival: !!p.flags?.new,
      isFeatured: !!p.flags?.featured,
      isStatement: !!p.flags?.statement,
      source: p.source,
      supplierId: partner?.id ?? null,
      agreementId: partner?.agreementId ?? null,
      unitCostCents: p.cost ? birr(p.cost) : wholesale ? birr(Math.round((p.price * 0.55) / 100) * 100) : null,
      internalNotes: "Demo concept product (fictional). Photography: see public/demo/asset-manifest.json.",
      // Stagger dates so "newest" sorting is meaningful.
      publishedAt: new Date(Date.now() - index * 30 * 3600_000),
      salesCount: (index * 7) % 23,
      seoDescription: p.description.slice(0, 155),
    };
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) {
      ids.set(p.slug, existing.id);
      continue;
    }
    const product = await prisma.product.create({ data });
    ids.set(p.slug, product.id);
    created++;

    await prisma.productImage.createMany({
      data: p.alt.map((alt, i) => ({ productId: product.id, url: `/demo/products/${p.slug}-${i + 1}.webp`, alt, position: i })),
    });

    for (const [ci, colour] of p.colours.entries()) {
      for (const [si, size] of p.sizes.entries()) {
        // Deterministic demo stock; a couple of sizes are sold out to show availability handling.
        const qty = (index + si + ci * 3) % 9 === 0 ? 0 : 2 + ((index * 3 + si + ci) % 5);
        const variant = await prisma.productVariant.create({
          data: {
            productId: product.id,
            sku: `${p.slug}-${colour.name}-${size}`.toUpperCase().replace(/[^A-Z0-9]+/g, "-").slice(0, 60),
            size,
            color: colour.name,
            colorHex: colour.hex,
            stockQuantity: qty,
            lowStockThreshold: 2,
            sortOrder: ci * 20 + si,
          },
        });
        if (qty > 0) {
          await prisma.inventoryMovement.create({ data: { variantId: variant.id, reason: "INITIAL", stockDelta: qty, stockAfter: qty, reservedAfter: 0, note: "Demo opening stock" } });
        }
      }
    }

    if (p.measure) {
      for (const [si, size] of p.sizes.entries()) {
        const row: Record<string, number> = {};
        for (const [k, v] of Object.entries(p.measure)) row[k] = Math.round((v + si * (SIZE_STEP[k] ?? 0)) * 10) / 10;
        await prisma.sizeMeasurement.create({ data: { productId: product.id, size, ...row } });
      }
    }
    for (const c of p.collections) await prisma.productCollection.create({ data: { productId: product.id, collectionId: collections.get(c)! } });
  }

  for (const [from, to] of DEMO_OUTFITS) {
    for (const [position, t] of to.entries()) {
      const productId = ids.get(from);
      const relatedId = ids.get(t);
      if (!productId || !relatedId) continue;
      await prisma.productRelation.upsert({
        where: { productId_relatedId_kind: { productId, relatedId, kind: "OUTFIT" } },
        create: { productId, relatedId, kind: "OUTFIT", position },
        update: {},
      });
    }
  }

  // An inactive sample code (no fake promotions are shown to customers).
  await prisma.discountCode.upsert({
    where: { code: "SAMPLE10" },
    create: { code: "SAMPLE10", type: "PERCENT", value: 10, description: "Sample code for testing. Inactive by default.", isActive: false },
    update: {},
  });

  console.log(
    `✓ ${CATEGORIES.length} categories, ${collections.size} collections, ${suppliers.size} demo suppliers, ${DEMO_PRODUCTS.length} demo products (${created} new)` +
      (retired.count ? `; archived ${retired.count} old placeholder products` : ""),
  );
}

async function main() {
  await admin();
  await settingsAndZones();
  await pages();
  await catalogue();
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
