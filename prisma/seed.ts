/**
 * Development seed. Safe to run repeatedly (upserts by unique keys).
 *
 * EVERYTHING here except the admin account is SAMPLE DATA for development:
 * sample suppliers, sample products with placeholder illustrations, placeholder delivery
 * fees and placeholder policy text. Replace it with real business data before launch.
 *
 *   pnpm db:seed
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Gender, type Prisma } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { normalizePhone } from "../src/lib/phone";
import { COLOURS, productImagePath, type Garment } from "../scripts/placeholders";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const SAMPLE = "Sample product for development. Replace with real product information.";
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

async function pages() {
  const pages: Record<string, [string, string]> = {
    about: [
      "About us",
      `${NOTE}\n\n## Contemporary fashion, thoughtfully selected\n\nWe bring together our own label and carefully chosen pieces from partner makers in one considered edit for women and men in Addis Ababa.\n\n## How we choose\n\n- Every piece is checked by our team before it is listed.\n- We photograph and measure garments ourselves, so sizes are described honestly.\n- We keep the range small and focused on pieces that are easy to wear together.`,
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
  console.log("✓ information pages (placeholder text)");
}

const CATEGORIES: [string, string, string[]][] = [
  ["Shirts", "shirts", ["chest", "shoulder", "length", "sleeve"]],
  ["T-shirts", "t-shirts", ["chest", "shoulder", "length"]],
  ["Tops", "tops", ["chest", "length"]],
  ["Knitwear", "knitwear", ["chest", "length", "sleeve"]],
  ["Jackets", "jackets", ["chest", "shoulder", "length", "sleeve"]],
  ["Trousers", "trousers", ["waist", "hip", "inseam", "length"]],
  ["Shorts", "shorts", ["waist", "hip", "length"]],
  ["Dresses", "dresses", ["chest", "waist", "hip", "length"]],
  ["Skirts", "skirts", ["waist", "hip", "length"]],
];

type SampleProduct = {
  name: string;
  gender: Gender;
  category: string;
  garment: Garment;
  price: number;
  colours: string[];
  sizes: string[];
  material: string;
  care: string;
  fit: string;
  description: string;
  source: "OWN_LABEL" | "PARTNER";
  supplier?: string;
  cost?: number;
  flags?: { new?: boolean; featured?: boolean; statement?: boolean };
  /** Base measurements for the first size; null = deliberately not measured (tests the "not measured" message). */
  measure: Partial<Record<"chestCm" | "waistCm" | "hipCm" | "shoulderCm" | "lengthCm" | "sleeveCm" | "inseamCm", number>> | null;
  collections?: string[];
  stock?: number;
};

const WASH = "Machine wash cold, gentle cycle. Do not tumble dry. Warm iron.";
const KNITCARE = "Hand wash cold. Dry flat in shade. Do not wring.";

const PRODUCTS: SampleProduct[] = [
  // Women
  { name: "Relaxed Linen Shirt", gender: "WOMEN", category: "shirts", garment: "shirt", price: 2600, colours: ["ivory", "sky-blue"], sizes: ["XS", "S", "M", "L"], material: "100% linen", care: WASH, fit: "Relaxed fit with dropped shoulders.", description: "An easy linen shirt with a soft collar and a slightly longer back hem. Wear it buttoned, open over a top, or tied at the waist.", source: "OWN_LABEL", cost: 1100, flags: { new: true, featured: true }, measure: { chestCm: 108, shoulderCm: 44, lengthCm: 70, sleeveCm: 56 }, collections: ["the-linen-edit"] },
  { name: "Wide-Leg Pleated Trousers", gender: "WOMEN", category: "trousers", garment: "trousers", price: 3200, colours: ["sand", "black"], sizes: ["XS", "S", "M", "L", "XL"], material: "65% polyester, 35% viscose", care: WASH, fit: "High rise, wide leg, full length.", description: "Fluid wide-leg trousers with front pleats and side pockets. Smart enough for the office and comfortable all day.", source: "OWN_LABEL", cost: 1300, flags: { new: true, featured: true }, measure: { waistCm: 66, hipCm: 100, inseamCm: 78, lengthCm: 106 }, collections: ["workwear-essentials"] },
  { name: "Wrap Midi Dress", gender: "WOMEN", category: "dresses", garment: "dress", price: 4800, colours: ["terracotta", "forest"], sizes: ["XS", "S", "M", "L"], material: "100% viscose", care: "Hand wash cold. Line dry in shade.", fit: "True wrap with adjustable tie; midi length.", description: "A true wrap dress in a soft, draping viscose with flutter sleeves and a midi hem.", source: "PARTNER", supplier: "Sample Atelier (Addis Ababa)", flags: { new: true, statement: true }, measure: { chestCm: 88, waistCm: 70, hipCm: 100, lengthCm: 118 }, collections: ["occasion"] },
  { name: "Ribbed Knit Top", gender: "WOMEN", category: "tops", garment: "top", price: 1650, colours: ["cream", "black", "dusty-pink"], sizes: ["S", "M", "L"], material: "95% cotton, 5% elastane", care: WASH, fit: "Close fitting with stretch.", description: "A fitted rib-knit top with a scoop neck. A base layer that works under jackets and over skirts.", source: "PARTNER", supplier: "Sample Knit Studio", flags: { featured: true }, measure: null, collections: ["workwear-essentials"] },
  { name: "Pleated Midi Skirt", gender: "WOMEN", category: "skirts", garment: "skirt", price: 2900, colours: ["camel", "navy"], sizes: ["XS", "S", "M", "L"], material: "100% polyester", care: WASH, fit: "Elasticated back waist; midi length.", description: "Sunray pleats that move as you walk. Pair with a knit top or tuck in a shirt.", source: "PARTNER", supplier: "Sample Atelier (Addis Ababa)", flags: { new: true }, measure: { waistCm: 66, hipCm: 110, lengthCm: 80 }, collections: ["occasion"] },
  { name: "Tailored Single-Breasted Blazer", gender: "WOMEN", category: "jackets", garment: "jacket", price: 6900, colours: ["charcoal", "camel"], sizes: ["XS", "S", "M", "L"], material: "70% polyester, 28% viscose, 2% elastane; lining 100% polyester", care: "Dry clean only.", fit: "Regular fit, hip length.", description: "A sharply cut blazer with notch lapels and flap pockets: the piece that finishes everything else in this edit.", source: "PARTNER", supplier: "Sample Imports Co.", flags: { featured: true, statement: true }, measure: { chestCm: 92, shoulderCm: 39, lengthCm: 72, sleeveCm: 60 }, collections: ["workwear-essentials"] },
  { name: "Oversized Cotton T-Shirt", gender: "WOMEN", category: "t-shirts", garment: "tshirt", price: 1250, colours: ["white", "black", "sage"], sizes: ["XS", "S", "M", "L", "XL"], material: "100% cotton, 220 gsm", care: WASH, fit: "Oversized; size down for a closer fit.", description: "A heavyweight cotton tee with a dropped shoulder and a clean crew neck.", source: "OWN_LABEL", cost: 480, flags: { new: true }, measure: { chestCm: 112, shoulderCm: 52, lengthCm: 66 } },
  { name: "Linen Wide Shorts", gender: "WOMEN", category: "shorts", garment: "shorts", price: 1900, colours: ["ivory", "olive"], sizes: ["XS", "S", "M", "L"], material: "55% linen, 45% cotton", care: WASH, fit: "High rise, relaxed leg.", description: "Breezy linen-blend shorts with an elasticated back and a tie waist.", source: "OWN_LABEL", cost: 750, measure: { waistCm: 64, hipCm: 104, lengthCm: 44 }, collections: ["the-linen-edit"] },
  { name: "Merino Crew Jumper", gender: "WOMEN", category: "knitwear", garment: "knit", price: 4200, colours: ["burgundy", "stone"], sizes: ["S", "M", "L"], material: "100% merino wool", care: KNITCARE, fit: "Regular fit.", description: "A fine-gauge merino jumper for cooler Addis evenings, with ribbed cuffs and hem.", source: "PARTNER", supplier: "Sample Imports Co.", measure: null },
  { name: "Satin Slip Dress", gender: "WOMEN", category: "dresses", garment: "dress", price: 4400, colours: ["mustard", "black"], sizes: ["XS", "S", "M"], material: "100% polyester satin", care: "Hand wash cold. Cool iron on reverse.", fit: "Bias cut; skims the body.", description: "A bias-cut slip dress with adjustable straps. Layer it over a tee by day.", source: "PARTNER", supplier: "Sample Atelier (Addis Ababa)", flags: { statement: true }, measure: { chestCm: 84, waistCm: 72, hipCm: 96, lengthCm: 112 }, collections: ["occasion"], stock: 2 },
  // Men
  { name: "Oxford Button-Down Shirt", gender: "MEN", category: "shirts", garment: "shirt", price: 2700, colours: ["sky-blue", "white"], sizes: ["S", "M", "L", "XL", "XXL"], material: "100% cotton Oxford", care: WASH, fit: "Regular fit. The model wears M.", description: "A classic Oxford shirt with a button-down collar and a curved hem that works tucked or untucked.", source: "OWN_LABEL", cost: 1150, flags: { new: true, featured: true }, measure: { chestCm: 108, shoulderCm: 46, lengthCm: 76, sleeveCm: 64 }, collections: ["workwear-essentials"] },
  { name: "Relaxed Linen Shirt", gender: "MEN", category: "shirts", garment: "shirt", price: 2800, colours: ["ivory", "olive"], sizes: ["S", "M", "L", "XL"], material: "100% linen", care: WASH, fit: "Relaxed fit.", description: "A breathable linen shirt with a camp collar. Made for warm afternoons.", source: "OWN_LABEL", cost: 1180, flags: { new: true }, measure: { chestCm: 116, shoulderCm: 48, lengthCm: 74, sleeveCm: 24 }, collections: ["the-linen-edit"] },
  { name: "Tapered Chinos", gender: "MEN", category: "trousers", garment: "trousers", price: 3100, colours: ["sand", "navy", "olive"], sizes: ["30", "32", "34", "36"], material: "98% cotton, 2% elastane", care: WASH, fit: "Mid rise, tapered leg.", description: "Everyday chinos with a touch of stretch and a clean tapered line.", source: "OWN_LABEL", cost: 1250, flags: { featured: true }, measure: { waistCm: 78, hipCm: 100, inseamCm: 80, lengthCm: 104 }, collections: ["workwear-essentials"] },
  { name: "Heavyweight Cotton T-Shirt", gender: "MEN", category: "t-shirts", garment: "tshirt", price: 1350, colours: ["black", "white", "forest"], sizes: ["S", "M", "L", "XL", "XXL"], material: "100% cotton, 240 gsm", care: WASH, fit: "Boxy fit.", description: "A substantial, structured tee that keeps its shape wash after wash.", source: "OWN_LABEL", cost: 520, flags: { new: true }, measure: { chestCm: 114, shoulderCm: 54, lengthCm: 70 } },
  { name: "Unstructured Cotton Blazer", gender: "MEN", category: "jackets", garment: "jacket", price: 7400, colours: ["navy", "stone"], sizes: ["S", "M", "L", "XL"], material: "100% cotton; half lined", care: "Dry clean only.", fit: "Regular fit; soft shoulder.", description: "A soft, half-lined blazer that dresses up chinos and dresses down trousers.", source: "PARTNER", supplier: "Sample Imports Co.", flags: { statement: true, featured: true }, measure: { chestCm: 104, shoulderCm: 45, lengthCm: 74, sleeveCm: 64 } },
  { name: "Merino Quarter-Zip", gender: "MEN", category: "knitwear", garment: "knit", price: 4300, colours: ["charcoal", "camel"], sizes: ["S", "M", "L", "XL"], material: "100% merino wool", care: KNITCARE, fit: "Regular fit.", description: "A lightweight merino layer with a quarter-zip collar.", source: "PARTNER", supplier: "Sample Knit Studio", measure: null },
  { name: "Drawstring Linen Trousers", gender: "MEN", category: "trousers", garment: "trousers", price: 2900, colours: ["ivory", "charcoal"], sizes: ["S", "M", "L", "XL"], material: "100% linen", care: WASH, fit: "Relaxed fit with drawstring waist.", description: "Easy linen trousers with a drawstring waist and side pockets.", source: "PARTNER", supplier: "Sample Atelier (Addis Ababa)", flags: { new: true }, measure: { waistCm: 76, hipCm: 108, inseamCm: 78 }, collections: ["the-linen-edit"] },
  { name: "Chino Shorts", gender: "MEN", category: "shorts", garment: "shorts", price: 1800, colours: ["sand", "navy"], sizes: ["30", "32", "34", "36"], material: "100% cotton twill", care: WASH, fit: "Above the knee.", description: "Clean-cut chino shorts with a 7-inch inseam.", source: "OWN_LABEL", cost: 700, measure: { waistCm: 78, hipCm: 104, lengthCm: 46 } },
  { name: "Statement Overshirt", gender: "MEN", category: "jackets", garment: "jacket", price: 5600, colours: ["rust", "denim"], sizes: ["M", "L", "XL"], material: "100% cotton corduroy", care: WASH, fit: "Relaxed fit; layer over a tee.", description: "A corduroy overshirt in a bold colour with two chest pockets.", source: "PARTNER", supplier: "Sample Imports Co.", flags: { statement: true, new: true }, measure: { chestCm: 118, shoulderCm: 50, lengthCm: 76, sleeveCm: 62 }, stock: 1 },
];

const SIZE_STEP: Record<string, number> = { chestCm: 4, waistCm: 4, hipCm: 4, shoulderCm: 1.5, lengthCm: 1.5, sleeveCm: 1, inseamCm: 0 };

async function catalogue() {
  const cats = new Map<string, string>();
  for (const [i, [name, slug, fields]] of CATEGORIES.entries()) {
    const c = await prisma.category.upsert({ where: { slug }, create: { name, slug, measurementFields: fields, sortOrder: i }, update: { measurementFields: fields } });
    cats.set(slug, c.id);
  }

  const collections = new Map<string, string>();
  for (const [i, [name, slug, description, image]] of (
    [
      ["The Linen Edit", "the-linen-edit", "Light, breathable linen for warm days in the city.", "/placeholders/campaign-story.svg"],
      ["Workwear Essentials", "workwear-essentials", "Sharp, comfortable pieces for the working week.", "/placeholders/campaign-men.svg"],
      ["Occasion", "occasion", "Dresses and statement pieces for celebrations and evenings out.", "/placeholders/campaign-women.svg"],
    ] as const
  ).entries()) {
    const c = await prisma.collection.upsert({ where: { slug }, create: { name, slug, description, imageUrl: image, isFeatured: true, sortOrder: i }, update: {} });
    collections.set(slug, c.id);
  }

  // SAMPLE suppliers and agreements (fictional; replace with real partners).
  const suppliers = new Map<string, { id: string; agreementId: string }>();
  const supplierDefs = [
    { name: "Sample Atelier (Addis Ababa)", type: "LOCAL" as const, agreement: { name: "Sample consignment terms", type: "CONSIGNMENT" as const, commissionBps: 3000 } },
    { name: "Sample Knit Studio", type: "LOCAL" as const, agreement: { name: "Sample commission terms", type: "COMMISSION" as const, commissionBps: 2500 } },
    { name: "Sample Imports Co.", type: "INTERNATIONAL" as const, agreement: { name: "Sample wholesale terms", type: "WHOLESALE" as const, commissionBps: null } },
  ];
  for (const s of supplierDefs) {
    const existing = await prisma.supplier.findFirst({ where: { name: s.name } });
    const supplier =
      existing ?? (await prisma.supplier.create({ data: { name: s.name, type: s.type, city: s.type === "LOCAL" ? "Addis Ababa" : null, notes: "SAMPLE SUPPLIER for development. Not a real business." } }));
    const agreement =
      (await prisma.supplierAgreement.findFirst({ where: { supplierId: supplier.id, name: s.agreement.name } })) ??
      (await prisma.supplierAgreement.create({
        data: { supplierId: supplier.id, ...s.agreement, status: "ACTIVE", effectiveFrom: new Date("2026-01-01T00:00:00+03:00"), settlementRule: "Sample: settle weekly for delivered orders", notes: "Sample agreement." },
      }));
    suppliers.set(s.name, { id: supplier.id, agreementId: agreement.id });
  }

  const ids = new Map<string, string>();
  for (const [index, p] of PRODUCTS.entries()) {
    const slug = `${p.gender === "MEN" ? "mens" : "womens"}-${p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    const partner = p.source === "PARTNER" ? suppliers.get(p.supplier!) : undefined;
    const isWholesale = p.supplier === "Sample Imports Co.";
    const data: Prisma.ProductUncheckedCreateInput = {
      slug,
      name: p.name,
      description: `${p.description}\n\n${SAMPLE}`,
      gender: p.gender,
      categoryId: cats.get(p.category)!,
      status: "PUBLISHED",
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
      unitCostCents: p.cost ? birr(p.cost) : isWholesale ? birr(Math.round(p.price * 0.55)) : null,
      internalNotes: "Sample data.",
      // Stagger dates so "newest" sorting is meaningful.
      publishedAt: new Date(Date.now() - index * 36 * 3600_000),
      salesCount: (index * 7) % 23,
    };
    const existing = await prisma.product.findUnique({ where: { slug } });
    if (existing) {
      ids.set(slug, existing.id);
      continue;
    }
    const product = await prisma.product.create({ data });
    ids.set(slug, product.id);

    await prisma.productImage.createMany({
      data: p.colours.flatMap((colour, ci) =>
        ([1, 2] as const).map((view) => ({
          productId: product.id,
          url: productImagePath(p.garment, colour, view),
          alt: `${p.name} in ${colour.replace(/-/g, " ")} (placeholder illustration${view === 2 ? ", detail" : ""})`,
          position: ci * 2 + view - 1,
        })),
      ),
    });

    for (const colour of p.colours) {
      const colourName = colour.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
      for (const [si, size] of p.sizes.entries()) {
        // Deterministic sample stock; a couple of sizes are sold out to exercise availability rules.
        const qty = p.stock ?? ((index + si + colour.length) % 7 === 0 ? 0 : 3 + ((index * 3 + si) % 6));
        const variant = await prisma.productVariant.create({
          data: { productId: product.id, sku: `${slug}-${colour}-${size}`.toUpperCase().slice(0, 60), size, color: colourName, colorHex: COLOURS[colour], stockQuantity: qty, lowStockThreshold: 2, sortOrder: si },
        });
        if (qty > 0) {
          await prisma.inventoryMovement.create({ data: { variantId: variant.id, reason: "INITIAL", stockDelta: qty, stockAfter: qty, reservedAfter: 0, note: "Sample opening stock" } });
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
    for (const c of p.collections ?? []) await prisma.productCollection.create({ data: { productId: product.id, collectionId: collections.get(c)! } });
  }

  // Outfits configured "by the team" (sample).
  const link = async (from: string, to: string[], kind: "OUTFIT" | "RELATED") => {
    for (const [position, t] of to.entries()) {
      const productId = ids.get(from);
      const relatedId = ids.get(t);
      if (!productId || !relatedId) continue;
      await prisma.productRelation.upsert({ where: { productId_relatedId_kind: { productId, relatedId, kind } }, create: { productId, relatedId, kind, position }, update: {} });
    }
  };
  await link("womens-relaxed-linen-shirt", ["womens-wide-leg-pleated-trousers", "womens-tailored-single-breasted-blazer"], "OUTFIT");
  await link("womens-tailored-single-breasted-blazer", ["womens-ribbed-knit-top", "womens-wide-leg-pleated-trousers"], "OUTFIT");
  await link("womens-pleated-midi-skirt", ["womens-ribbed-knit-top", "womens-tailored-single-breasted-blazer"], "OUTFIT");
  await link("mens-oxford-button-down-shirt", ["mens-tapered-chinos", "mens-unstructured-cotton-blazer"], "OUTFIT");
  await link("mens-unstructured-cotton-blazer", ["mens-heavyweight-cotton-t-shirt", "mens-tapered-chinos"], "OUTFIT");
  await link("mens-relaxed-linen-shirt", ["mens-drawstring-linen-trousers"], "OUTFIT");

  // An inactive sample code (no fake promotions are shown to customers).
  await prisma.discountCode.upsert({
    where: { code: "SAMPLE10" },
    create: { code: "SAMPLE10", type: "PERCENT", value: 10, description: "Sample code for testing. Inactive by default.", isActive: false },
    update: {},
  });

  console.log(`✓ ${CATEGORIES.length} categories, ${collections.size} collections, ${suppliers.size} sample suppliers, ${PRODUCTS.length} sample products`);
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
