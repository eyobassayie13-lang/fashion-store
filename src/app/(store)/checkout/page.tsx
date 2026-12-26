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
import { DEMO_COPY, isDemoMode } from "@/config/demo";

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
    <div className="mx-auto max-w-screen-xl px-5 pt-10 lg:px-10 lg:pt-14">
      <h1 className="display text-5xl">{isDemoMode() ? "Sandbox checkout" : "Checkout"}</h1>
      {isDemoMode() && (
        <p role="note" className="mt-4 max-w-2xl border-l-2 border-accent bg-accent-soft/60 px-4 py-3 text-sm text-ink-soft">
          {DEMO_COPY.checkout}
        </p>
      )}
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
