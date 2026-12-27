import "server-only";
import { prisma } from "@/lib/db";

/**
 * Customer-facing order view. Deliberately selects no supplier, source, cost or
 * commission fields: those stay in the admin area only.
 */
const customerOrderSelect = {
  id: true,
  orderNumber: true,
  accessToken: true,
  userId: true,
  status: true,
  isDemo: true,
  paymentMethod: true,
  paymentStatus: true,
  customerName: true,
  phone: true,
  email: true,
  city: true,
  subcity: true,
  addressLine: true,
  deliveryInstructions: true,
  customerNotes: true,
  deliveryEstimate: true,
  subtotalCents: true,
  discountCents: true,
  discountCodeText: true,
  deliveryFeeCents: true,
  totalCents: true,
  createdAt: true,
  deliveredAt: true,
  items: {
    select: {
      id: true,
      productName: true,
      productSlug: true,
      imageUrl: true,
      size: true,
      color: true,
      unitPriceCents: true,
      quantity: true,
      lineTotalCents: true,
      returnRequests: { select: { id: true, type: true, status: true, quantity: true, createdAt: true } },
    },
  },
  statusHistory: { select: { toStatus: true, createdAt: true }, orderBy: { createdAt: "asc" as const } },
  shipment: { select: { status: true, provider: true, courierName: true, courierPhone: true, trackingReference: true, dispatchedAt: true } },
} as const;

export type CustomerOrder = NonNullable<Awaited<ReturnType<typeof findCustomerOrder>>>;

/**
 * Access rules: the signed-in owner, or anyone holding the unguessable access token
 * (guest checkout link). A user id from the browser is never trusted.
 */
export async function findCustomerOrder(orderNumber: string, access: { userId?: string | null; token?: string | null }) {
  const order = await prisma.order.findUnique({ where: { orderNumber }, select: customerOrderSelect });
  if (!order) return null;
  const ownsIt = !!access.userId && order.userId === access.userId;
  const hasToken = !!access.token && access.token.length >= 20 && timingSafeEq(access.token, order.accessToken);
  return ownsIt || hasToken ? order : null;
}

function timingSafeEq(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
