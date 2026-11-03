import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCartSummary } from "@/server/cart";
import { getSettings } from "@/server/settings";
import { paymentOptions } from "@/server/payments";
import { getCurrentUser } from "@/lib/auth/session";
import { randomToken } from "@/lib/tokens";
import { formatPhone } from "@/lib/phone";
import { CheckoutForm } from "@/components/store/checkout-form";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const [cart, zones, settings, user] = await Promise.all([
    getCartSummary(),
    prisma.deliveryZone.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    getSettings(),
    getCurrentUser(),
  ]);
  if (cart.lines.length === 0) redirect("/cart");
  if (cart.hasIssues) redirect("/cart");

  const address = user
    ? await prisma.address.findFirst({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] })
    : null;
  const defaultZone = address ? zones.find((z) => z.city === address.city && z.name === address.subcity) : undefined;

  return (
    <div className="mx-auto max-w-screen-xl px-4 pt-8 lg:px-8">
      <h1 className="display text-4xl">Checkout</h1>
      <CheckoutForm
        idempotencyKey={randomToken(24)}
        signedIn={!!user}
        defaults={{
          customerName: address?.recipient ?? user?.name ?? "",
          phone: address ? formatPhone(address.phone) : user ? formatPhone(user.phone) : "",
          email: user?.email ?? "",
          deliveryZoneId: defaultZone?.id ?? "",
          addressLine: address?.addressLine ?? "",
          deliveryInstructions: address?.instructions ?? "",
        }}
        zones={zones.map((z) => ({ id: z.id, label: `${z.name}, ${z.city}`, feeCents: z.feeCents, freeThresholdCents: z.freeThresholdCents, estimate: z.estimate }))}
        payments={paymentOptions(settings)}
        cart={{
          lines: cart.lines.map((l) => ({ id: l.id, name: l.name, size: l.size, color: l.color, quantity: l.quantity, lineTotalCents: l.lineTotalCents, image: l.image })),
          subtotalCents: cart.subtotalCents,
          discountCents: cart.discountCents,
          discountCode: cart.discountCode,
        }}
      />
    </div>
  );
}
