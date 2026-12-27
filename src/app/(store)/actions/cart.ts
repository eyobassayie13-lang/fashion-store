"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { findCart, getOrCreateCart, MAX_LINE_QTY } from "@/server/cart";
import { evaluateDiscount, subtotalOf } from "@/server/pricing";
import { getCartSummary } from "@/server/cart";
import { isSellable, SELLABLE_SELECT } from "@/server/visibility";

export type CartActionState = { ok: boolean; message: string } | null;

const addSchema = z.object({ variantId: z.string().min(1), quantity: z.coerce.number().int().min(1).max(MAX_LINE_QTY).default(1) });

export async function addToCart(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  const parsed = addSchema.safeParse({ variantId: formData.get("variantId"), quantity: formData.get("quantity") ?? 1 });
  if (!parsed.success) return { ok: false, message: "Please choose a size." };
  const { variantId, quantity } = parsed.data;

  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    select: { isActive: true, stockQuantity: true, reservedQuantity: true, product: { select: SELLABLE_SELECT } },
  });
  if (!variant || !variant.isActive || !isSellable(variant.product)) {
    return { ok: false, message: "This item is not available." };
  }
  const available = variant.stockQuantity - variant.reservedQuantity;
  if (available <= 0) return { ok: false, message: "Sorry, this size is sold out." };

  const cart = await getOrCreateCart();
  const existing = await prisma.cartItem.findUnique({ where: { cartId_variantId: { cartId: cart.id, variantId } } });
  const desired = (existing?.quantity ?? 0) + quantity;
  const capped = Math.min(desired, available, MAX_LINE_QTY);
  if (existing && capped <= existing.quantity) {
    return { ok: false, message: `You already have the maximum available (${existing.quantity}) in your bag.` };
  }
  await prisma.cartItem.upsert({
    where: { cartId_variantId: { cartId: cart.id, variantId } },
    create: { cartId: cart.id, variantId, quantity: capped },
    update: { quantity: capped },
  });
  revalidatePath("/", "layout");
  return { ok: true, message: capped < desired ? `Added. Only ${capped} available in this size.` : "Added to your bag." };
}

/** Adds several pieces at once (an outfit). All or nothing, so a shopper never gets half a look by surprise. */
export async function addPieces(variantIds: string[]): Promise<{ ok: boolean; message: string }> {
  const parsed = z.array(z.string().min(1)).min(1).max(8).safeParse(variantIds);
  if (!parsed.success) return { ok: false, message: "Please choose a size for each piece." };
  const ids = [...new Set(parsed.data)];
  const variants = await prisma.productVariant.findMany({
    where: { id: { in: ids } },
    select: { id: true, isActive: true, stockQuantity: true, reservedQuantity: true, product: { select: { name: true, ...SELLABLE_SELECT } } },
  });
  if (variants.length !== ids.length) return { ok: false, message: "One of these pieces is no longer available." };
  const cart = await getOrCreateCart();
  const inBag = new Map(
    (await prisma.cartItem.findMany({ where: { cartId: cart.id, variantId: { in: ids } } })).map((i) => [i.variantId, i.quantity]),
  );
  for (const v of variants) {
    const available = v.stockQuantity - v.reservedQuantity;
    if (!v.isActive || !isSellable(v.product) || available <= 0) return { ok: false, message: `${v.product.name} is sold out in this size.` };
    const have = inBag.get(v.id) ?? 0;
    if (have >= Math.min(available, MAX_LINE_QTY)) return { ok: false, message: `You already have every ${v.product.name} we can offer in this size (${have}).` };
  }
  await prisma.$transaction(
    ids.map((variantId) =>
      prisma.cartItem.upsert({
        where: { cartId_variantId: { cartId: cart.id, variantId } },
        create: { cartId: cart.id, variantId, quantity: 1 },
        update: { quantity: { increment: 1 } },
      }),
    ),
  );
  revalidatePath("/", "layout");
  return { ok: true, message: ids.length === 1 ? "Added to your bag." : `${ids.length} pieces added to your bag.` };
}

async function ownedItem(itemId: string) {
  const cart = await findCart();
  if (!cart) return null;
  // Scoped by cart id: a customer can only change lines in their own bag.
  return prisma.cartItem.findFirst({ where: { id: itemId, cartId: cart.id } });
}

export async function updateCartQuantity(formData: FormData): Promise<void> {
  const itemId = String(formData.get("itemId") ?? "");
  const quantity = Number(formData.get("quantity"));
  const item = await ownedItem(itemId);
  if (!item || !Number.isInteger(quantity)) return;
  if (quantity <= 0) await prisma.cartItem.delete({ where: { id: item.id } });
  else await prisma.cartItem.update({ where: { id: item.id }, data: { quantity: Math.min(quantity, MAX_LINE_QTY) } });
  revalidatePath("/", "layout");
}

export async function removeCartItem(formData: FormData): Promise<void> {
  const item = await ownedItem(String(formData.get("itemId") ?? ""));
  if (item) await prisma.cartItem.delete({ where: { id: item.id } });
  revalidatePath("/", "layout");
}

export async function applyDiscountCode(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  const code = String(formData.get("code") ?? "").trim().toUpperCase().slice(0, 40);
  if (!code) return { ok: false, message: "Enter a code." };
  const cart = await findCart();
  if (!cart) return { ok: false, message: "Your bag is empty." };
  const summary = await getCartSummary();
  const rule = await prisma.discountCode.findUnique({ where: { code } });
  const result = evaluateDiscount(rule, subtotalOf(summary.lines.filter((l) => !l.issue)));
  if (!result.ok) return { ok: false, message: result.reason };
  await prisma.cart.update({ where: { id: cart.id }, data: { discountCode: code } });
  revalidatePath("/", "layout");
  return { ok: true, message: `Code ${code} applied.` };
}

export async function removeDiscountCode(): Promise<void> {
  const cart = await findCart();
  if (cart) await prisma.cart.update({ where: { id: cart.id }, data: { discountCode: null } });
  revalidatePath("/", "layout");
}
