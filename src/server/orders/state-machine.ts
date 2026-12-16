/**
 * Order lifecycle. Every status change goes through `checkTransition`, so no caller
 * can skip required steps (for example, an admin cannot mark an order PAID; only a
 * server-side payment verification can).
 */

export const ORDER_STATUSES = [
  "PENDING_PAYMENT",
  "PAYMENT_PENDING",
  "PAID",
  "CONFIRMED",
  "PROCESSING",
  "READY_FOR_DISPATCH",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "RETURN_REQUESTED",
  "RETURNED",
  "REFUNDED",
] as const;
export type OrderStatusT = (typeof ORDER_STATUSES)[number];

export type Actor = "admin" | "system" | "customer";
export type PaymentMethodT = "CASH_ON_DELIVERY" | "MOCK" | "CHAPA" | "ARIFPAY";
export type PaymentStatusT = "UNPAID" | "PENDING" | "PAID" | "FAILED" | "REFUNDED" | "PARTIALLY_REFUNDED";

type Rule = { to: OrderStatusT; actors: Actor[] };

const RULES: Record<OrderStatusT, Rule[]> = {
  PENDING_PAYMENT: [
    { to: "PAYMENT_PENDING", actors: ["system"] },
    { to: "CONFIRMED", actors: ["admin"] }, // cash-on-delivery only (guarded below)
    { to: "CANCELLED", actors: ["admin", "customer", "system"] },
  ],
  PAYMENT_PENDING: [
    { to: "PAID", actors: ["system"] },
    { to: "PENDING_PAYMENT", actors: ["system"] }, // payment failed, customer may retry
    { to: "CANCELLED", actors: ["admin", "customer", "system"] },
  ],
  PAID: [
    { to: "CONFIRMED", actors: ["admin"] },
    { to: "CANCELLED", actors: ["admin"] },
  ],
  CONFIRMED: [
    { to: "PROCESSING", actors: ["admin"] },
    { to: "CANCELLED", actors: ["admin", "customer"] }, // customer only while unpaid (guarded below)
  ],
  PROCESSING: [
    { to: "READY_FOR_DISPATCH", actors: ["admin"] },
    { to: "CANCELLED", actors: ["admin"] },
  ],
  READY_FOR_DISPATCH: [
    { to: "SHIPPED", actors: ["admin"] },
    { to: "PROCESSING", actors: ["admin"] },
    { to: "CANCELLED", actors: ["admin"] },
  ],
  SHIPPED: [
    { to: "DELIVERED", actors: ["admin"] },
    { to: "RETURNED", actors: ["admin"] }, // delivery failed and goods came back
  ],
  DELIVERED: [{ to: "RETURN_REQUESTED", actors: ["admin", "customer"] }],
  RETURN_REQUESTED: [
    { to: "RETURNED", actors: ["admin"] },
    { to: "DELIVERED", actors: ["admin"] }, // request rejected, or exchange completed
  ],
  RETURNED: [{ to: "REFUNDED", actors: ["admin"] }],
  CANCELLED: [{ to: "REFUNDED", actors: ["admin"] }],
  REFUNDED: [],
};

export type TransitionContext = {
  actor: Actor;
  paymentMethod: PaymentMethodT;
  paymentStatus: PaymentStatusT;
  /** For cash-on-delivery: the admin confirms the cash was collected when marking DELIVERED. */
  cashCollected?: boolean;
};

export type TransitionCheck = { ok: true } | { ok: false; reason: string };

export function allowedNextStatuses(from: OrderStatusT, ctx: TransitionContext): OrderStatusT[] {
  return RULES[from]
    .map((r) => r.to)
    .filter((to) => checkTransition(from, to, ctx).ok);
}

export function checkTransition(from: OrderStatusT, to: OrderStatusT, ctx: TransitionContext): TransitionCheck {
  if (from === to) return { ok: false, reason: "The order already has this status." };
  const rule = RULES[from].find((r) => r.to === to);
  if (!rule) return { ok: false, reason: `An order cannot move from ${label(from)} to ${label(to)}.` };
  if (!rule.actors.includes(ctx.actor)) return { ok: false, reason: `This change is not allowed for ${ctx.actor}s.` };

  const isCod = ctx.paymentMethod === "CASH_ON_DELIVERY";
  const isPaid = ctx.paymentStatus === "PAID" || ctx.paymentStatus === "PARTIALLY_REFUNDED";

  if (from === "PENDING_PAYMENT" && to === "CONFIRMED" && !isCod) {
    return { ok: false, reason: "Online-payment orders are confirmed only after payment is verified." };
  }
  if (from === "CONFIRMED" && to === "CANCELLED" && ctx.actor === "customer" && isPaid) {
    return { ok: false, reason: "Paid orders must be cancelled by our team so a refund can be arranged." };
  }
  if (from === "SHIPPED" && to === "DELIVERED" && isCod && !ctx.cashCollected) {
    return { ok: false, reason: "Confirm that the cash was collected before marking a cash-on-delivery order delivered." };
  }
  if (from === "SHIPPED" && to === "DELIVERED" && !isCod && !isPaid) {
    return { ok: false, reason: "This order has no verified payment." };
  }
  if (to === "REFUNDED" && !isPaid && ctx.paymentStatus !== "REFUNDED") {
    return { ok: false, reason: "Only orders with a verified payment can be refunded." };
  }
  return { ok: true };
}

/** Statuses where reserved stock must be released back to available stock. */
export function releasesReservation(from: OrderStatusT, to: OrderStatusT): boolean {
  return to === "CANCELLED" && !["SHIPPED", "DELIVERED", "RETURN_REQUESTED", "RETURNED", "REFUNDED"].includes(from);
}

/** Leaving the warehouse converts reserved units into sold units. */
export function commitsStock(to: OrderStatusT): boolean {
  return to === "SHIPPED";
}

export function label(status: string): string {
  return status
    .toLowerCase()
    .split("_")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

/** Customer-facing wording. */
export function customerLabel(status: OrderStatusT): string {
  switch (status) {
    case "PENDING_PAYMENT":
      return "Awaiting payment";
    case "PAYMENT_PENDING":
      return "Payment processing";
    case "PAID":
      return "Payment received";
    case "CONFIRMED":
      return "Confirmed";
    case "PROCESSING":
      return "Being prepared";
    case "READY_FOR_DISPATCH":
      return "Ready for dispatch";
    case "SHIPPED":
      return "Out for delivery";
    case "DELIVERED":
      return "Delivered";
    case "CANCELLED":
      return "Cancelled";
    case "RETURN_REQUESTED":
      return "Return requested";
    case "RETURNED":
      return "Returned";
    case "REFUNDED":
      return "Refunded";
  }
}
