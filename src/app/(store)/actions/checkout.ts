"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { ORDER_ACCESS_COOKIE } from "@/lib/order-access";
import { getCurrentUser } from "@/lib/auth/session";
import { findCart } from "@/server/cart";
import { CheckoutError, placeOrder, startOnlinePayment } from "@/server/orders/service";
import { checkoutSchema, fieldErrors, formToObject, type FormState } from "@/lib/validation";
import { prisma } from "@/lib/db";
import { clientIp, hit } from "@/server/rate-limit";
import { PaymentConfigurationError } from "@/server/payments/types";



export async function submitCheckout(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = formToObject(formData, ["saveAddress"]);
  const values = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, String(v)]));
  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values, message: "Please check the highlighted fields." };

  const cart = await findCart();
  if (!cart) return { message: "Your bag is empty.", values };
  const ip = await clientIp();
  if (ip && !(await hit(`checkout:${ip}`, 20, 60))) {
    return { message: "Too many orders from this connection. Please try again later or contact us.", values };
  }
  const user = await getCurrentUser();

  let result;
  try {
    result = await placeOrder(parsed.data, cart.id, user?.id ?? null);
  } catch (e) {
    if (e instanceof CheckoutError || e instanceof PaymentConfigurationError) return { message: e.message, values };
    // Log only the error type and code: database errors can embed query values
    // (customer name, phone, address), which must not end up in server logs.
    const err = e as { name?: string; code?: string };
    console.error("checkout failed", { name: err?.name ?? "unknown", code: err?.code ?? null });
    return { message: "Something went wrong while placing your order. You have not been charged. Please try again.", values };
  }
  // Lets this browser (and only this browser) return to a guest order after visiting the payment page.
  (await cookies()).set(ORDER_ACCESS_COOKIE, result.accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
  if (result.checkoutUrl) redirect(result.checkoutUrl);
  redirect(`/orders/${result.orderNumber}?t=${result.accessToken}&placed=1`);
}

/** Lets the customer retry an online payment for an order that is still awaiting payment. */
export async function retryPayment(formData: FormData): Promise<void> {
  const orderNumber = String(formData.get("orderNumber") ?? "");
  const token = String(formData.get("t") ?? "");
  const order = await prisma.order.findUnique({ where: { orderNumber } });
  const user = await getCurrentUser();
  const allowed = order && (order.accessToken === token || (user && order.userId === user.id));
  if (!order || !allowed || order.status !== "PENDING_PAYMENT" || order.paymentMethod === "CASH_ON_DELIVERY") {
    redirect("/account/orders");
  }
  const url = await startOnlinePayment(order.id);
  redirect(url);
}
