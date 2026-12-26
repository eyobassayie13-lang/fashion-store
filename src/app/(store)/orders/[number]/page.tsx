import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { findCustomerOrder } from "@/server/customer-orders";
import { ORDER_ACCESS_COOKIE } from "@/lib/order-access";
import { OrderDetail } from "@/components/store/order-detail";
import { retryPayment } from "../../actions/checkout";
import { Notice } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

export default async function GuestOrderPage({ params, searchParams }: PageProps<"/orders/[number]">) {
  const { number } = await params;
  const sp = await searchParams;
  const queryToken = typeof sp.t === "string" ? sp.t : null;
  const cookieToken = (await cookies()).get(ORDER_ACCESS_COOKIE)?.value ?? null;
  const user = await getCurrentUser();

  const order =
    (await findCustomerOrder(number, { userId: user?.id, token: queryToken })) ??
    (await findCustomerOrder(number, { token: cookieToken }));
  if (!order) notFound();

  const placed = sp.placed === "1";
  const paid = sp.payment === "paid";
  const failed = sp.payment === "failed";
  const pending = sp.payment === "pending";
  const canRetry = order.status === "PENDING_PAYMENT" && order.paymentMethod !== "CASH_ON_DELIVERY";

  return (
    <div className="mx-auto max-w-screen-xl px-5 pt-8 lg:px-10">
      {(placed || paid) && (
        <div className="mb-10 text-center">
          <p className="eyebrow text-accent">Thank you</p>
          <h1 className="display mt-3 text-4xl lg:text-5xl">Your order is in.</h1>
          <p className="mx-auto mt-4 max-w-lg text-sm text-ink-soft">
            Order <strong>{order.orderNumber}</strong>.{" "}
            {order.paymentMethod === "CASH_ON_DELIVERY"
              ? "We will call you to confirm before delivery. Please have the total ready in cash or mobile money."
              : "Your payment has been verified. We will call you to arrange delivery."}
          </p>
        </div>
      )}
      {!(placed || paid) && <h1 className="display mb-8 text-4xl">Order {order.orderNumber}</h1>}

      {failed && (
        <div className="mb-6">
          <Notice tone="danger">Your payment did not go through and you have not been charged. You can try again below.</Notice>
        </div>
      )}
      {pending && (
        <div className="mb-6">
          <Notice tone="warning">We are still waiting for the payment provider to confirm your payment. Refresh this page in a minute.</Notice>
        </div>
      )}

      <OrderDetail
        order={order}
        actions={
          <>
            {canRetry && (
              <form action={retryPayment} className="bg-stone p-6">
                <input type="hidden" name="orderNumber" value={order.orderNumber} />
                <input type="hidden" name="t" value={order.accessToken} />
                <p className="text-sm">This order is awaiting payment. Unpaid orders are cancelled automatically after a while.</p>
                <button type="submit" className="mt-4 h-11 bg-ink px-6 text-xs font-semibold uppercase tracking-wider text-paper">
                  Pay now
                </button>
              </form>
            )}
            {!user && (
              <p className="text-sm text-muted">
                Bookmark this page to check your order later, or{" "}
                <Link href="/register" className="text-ink underline underline-offset-4">
                  create an account
                </Link>{" "}
                for faster checkout next time.
              </p>
            )}
          </>
        }
      />
    </div>
  );
}
