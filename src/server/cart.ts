import "server-only";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { randomToken, sha256 } from "@/lib/tokens";
import { getCurrentUser } from "@/lib/auth/session";
import { isSellable, SELLABLE_SELECT } from "@/server/visibility";
import { computeTotals, deliveryFeeFor, evaluateDiscount, subtotalOf } from "@/server/pricing";

export const CART_COOKIE = "cart";
export const MAX_LINE_QTY = 10;

/**
 * The cart lives in the database. Anonymous carts are identified by a random cookie
 * token (only its hash is stored); signed-in customers have one cart linked to their account.
 * Prices and stock are always read from the database, never from the browser.
 */
export async function findCart(): Promise<{ id: string } | null> {
  const user = await getCurrentUser();
  if (user) return prisma.cart.findUnique({ where: { userId: user.id }, select: { id: true } });
  const token = (await cookies()).get(CART_COOKIE)?.value;
  if (!token) return null;
  return prisma.cart.findUnique({ where: { tokenHash: sha256(token) }, select: { id: true } });
}

export async function getOrCreateCart(): Promise<{ id: string }> {
  const existing = await findCart();
  if (existing) return existing;
  const user = await getCurrentUser();
  if (user) {
    return prisma.cart.upsert({ where: { userId: user.id }, create: { userId: user.id }, update: {}, select: { id: true } });
  }
  const token = randomToken(24);
  const cart = await prisma.cart.create({ data: { tokenHash: sha256(token) }, select: { id: true } });
  (await cookies()).set(CART_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
  });
  return cart;
}

/** After login/registration: move anonymous cart lines into the account's cart. */
export async function mergeAnonymousCart(userId: string): Promise<void> {
  const jar = await cookies();
  const token = jar.get(CART_COOKIE)?.value;
  if (!token) return;
  const anon = await prisma.cart.findUnique({ where: { tokenHash: sha256(token) }, include: { items: true } });
  jar.delete(CART_COOKIE);
  if (!anon) return;
  await prisma.$transaction(async (tx) => {
    const target = await tx.cart.upsert({ where: { userId }, create: { userId }, update: {} });
    for (const item of anon.items) {
      const existing = await tx.cartItem.findUnique({
        where: { cartId_variantId: { cartId: target.id, variantId: item.variantId } },
      });
      const quantity = Math.min(MAX_LINE_QTY, (existing?.quantity ?? 0) + item.quantity);
      await tx.cartItem.upsert({
        where: { cartId_variantId: { cartId: target.id, variantId: item.variantId } },
        create: { cartId: target.id, variantId: item.variantId, quantity },
        update: { quantity },
      });
    }
    if (anon.discountCode && !target.discountCode) {
      await tx.cart.update({ where: { id: target.id }, data: { discountCode: anon.discountCode } });
    }
    await tx.cart.delete({ where: { id: anon.id } });
  });
}

export type CartLine = {
  id: string;
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  image: { url: string; alt: string } | null;
  size: string;
  color: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  available: number;
  /** Problem that blocks checkout for this line, if any. */
  issue: string | null;
};

export type CartSummary = {
  id: string | null;
  lines: CartLine[];
  itemCount: number;
  subtotalCents: number;
  discountCents: number;
  discountCode: string | null;
  discountMessage: string | null;
  deliveryFeeCents: number | null;
  totalCents: number;
  hasIssues: boolean;
};

const EMPTY: CartSummary = {
  id: null,
  lines: [],
  itemCount: 0,
  subtotalCents: 0,
  discountCents: 0,
  discountCode: null,
  discountMessage: null,
  deliveryFeeCents: null,
  totalCents: 0,
  hasIssues: false,
};

export async function getCartSummary(opts: { deliveryZoneId?: string | null } = {}): Promise<CartSummary> {
  const ref = await findCart();
  if (!ref) return EMPTY;
  const cart = await prisma.cart.findUnique({
    where: { id: ref.id },
    select: {
      id: true,
      discountCode: true,
      items: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          quantity: true,
          variant: {
            select: {
              id: true,
              size: true,
              color: true,
              isActive: true,
              stockQuantity: true,
              reservedQuantity: true,
              product: {
                select: {
                  id: true,
                  slug: true,
                  name: true,
                  priceCents: true,
                  ...SELLABLE_SELECT,
                  images: { select: { url: true, alt: true }, orderBy: { position: "asc" }, take: 1 },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!cart) return EMPTY;

  const lines: CartLine[] = cart.items.map((item) => {
    const v = item.variant;
    const available = v.isActive ? Math.max(0, v.stockQuantity - v.reservedQuantity) : 0;
    let issue: string | null = null;
    if (!isSellable(v.product) || !v.isActive) issue = "No longer available.";
    else if (available === 0) issue = "Out of stock in this size.";
    else if (item.quantity > available) issue = `Only ${available} available. Please reduce the quantity.`;
    return {
      id: item.id,
      variantId: v.id,
      productId: v.product.id,
      slug: v.product.slug,
      name: v.product.name,
      image: v.product.images[0] ?? null,
      size: v.size,
      color: v.color,
      unitPriceCents: v.product.priceCents,
      quantity: item.quantity,
      lineTotalCents: v.product.priceCents * item.quantity,
      available,
      issue,
    };
  });

  const valid = lines.filter((l) => !l.issue);
  const subtotal = subtotalOf(valid);

  let discountCents = 0;
  let discountMessage: string | null = null;
  if (cart.discountCode) {
    const rule = await prisma.discountCode.findUnique({ where: { code: cart.discountCode } });
    const result = evaluateDiscount(rule, subtotal);
    if (result.ok) discountCents = result.discountCents;
    else discountMessage = result.reason;
  }

  let deliveryFeeCents: number | null = null;
  if (opts.deliveryZoneId) {
    const zone = await prisma.deliveryZone.findUnique({ where: { id: opts.deliveryZoneId } });
    deliveryFeeCents = deliveryFeeFor(zone, subtotal - discountCents);
  }
  const totals = computeTotals(valid, discountCents, deliveryFeeCents ?? 0);

  return {
    id: cart.id,
    lines,
    itemCount: lines.reduce((n, l) => n + l.quantity, 0),
    subtotalCents: totals.subtotalCents,
    discountCents: totals.discountCents,
    discountCode: cart.discountCode,
    discountMessage,
    deliveryFeeCents,
    totalCents: totals.totalCents,
    hasIssues: lines.some((l) => l.issue),
  };
}

export async function cartItemCount(): Promise<number> {
  const ref = await findCart();
  if (!ref) return 0;
  const agg = await prisma.cartItem.aggregate({ where: { cartId: ref.id }, _sum: { quantity: true } });
  return agg._sum.quantity ?? 0;
}
