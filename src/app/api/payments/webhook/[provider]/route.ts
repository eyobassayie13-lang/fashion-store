import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { getProvider } from "@/server/payments";
import { confirmPayment } from "@/server/orders/service";
import { PaymentConfigurationError } from "@/server/payments/types";

/**
 * Payment provider callbacks. The callback body is never trusted on its own: after
 * authenticating and de-duplicating it, we ask the provider for the real result
 * (confirmPayment → provider.verify) and only then change the order.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/payments/webhook/[provider]">) {
  const { provider: slug } = await ctx.params;
  const method = slug.toUpperCase().replace(/-/g, "_");
  const provider = getProvider(method);
  if (!provider || method === "CASH_ON_DELIVERY" || !provider.isEnabled()) return Response.json({ error: "unknown provider" }, { status: 404 });

  const raw = await request.text();
  if (raw.length > 64_000) return Response.json({ error: "payload too large" }, { status: 413 });

  let parsed;
  try {
    parsed = await provider.parseWebhook(request, raw);
  } catch (e) {
    if (e instanceof PaymentConfigurationError) return Response.json({ error: "provider not configured" }, { status: 503 });
    throw e;
  }
  if (!parsed) return Response.json({ error: "invalid signature or payload" }, { status: 401 });

  const payment = await prisma.payment.findUnique({ where: { reference: parsed.reference }, select: { id: true } });
  try {
    await prisma.paymentEvent.create({
      data: {
        provider: provider.method,
        eventKey: parsed.eventKey,
        paymentId: payment?.id ?? null,
        payload: parsed.payload as Prisma.InputJsonValue,
      },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return Response.json({ ok: true, duplicate: true });
    }
    throw e;
  }
  if (!payment) return Response.json({ ok: true, ignored: "unknown reference" });

  const { outcome } = await confirmPayment(parsed.reference);
  await prisma.paymentEvent.update({ where: { eventKey: parsed.eventKey }, data: { outcome } });
  return Response.json({ ok: true, outcome });
}
