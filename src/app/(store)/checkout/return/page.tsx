import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { confirmPayment } from "@/server/orders/service";
import { ORDER_ACCESS_COOKIE } from "@/lib/order-access";
import { ButtonLink } from "@/components/ui/button";

/**
 * The customer's browser lands here after the payment page. Arriving here proves nothing:
 * we ask the provider for the real result (confirmPayment) before showing anything.
 */
export default async function PaymentReturnPage({ searchParams }: PageProps<"/checkout/return">) {
  const sp = await searchParams;
  const reference = typeof sp.reference === "string" ? sp.reference : "";
  const payment = reference ? await prisma.payment.findUnique({ where: { reference }, select: { order: { select: { orderNumber: true, accessToken: true, userId: true } } } }) : null;

  if (payment) {
    const { outcome } = await confirmPayment(reference);
    const user = await getCurrentUser();
    const cookieToken = (await cookies()).get(ORDER_ACCESS_COOKIE)?.value;
    const o = payment.order;
    const mayView = (user && o.userId === user.id) || cookieToken === o.accessToken;
    if (mayView) {
      const result = outcome === "paid" || outcome === "already-paid" ? "paid" : outcome === "pending" || outcome === "mismatch" ? "pending" : "failed";
      redirect(`/orders/${o.orderNumber}?payment=${result}`);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="display text-3xl">We are checking your payment</h1>
      <p className="mt-4 text-muted-foreground">
        If your payment went through, your order will be confirmed shortly. Sign in or use the link from your order to see its status.
      </p>
      <ButtonLink href="/account/orders" variant="outline" className="mt-8">
        My orders
      </ButtonLink>
    </div>
  );
}
