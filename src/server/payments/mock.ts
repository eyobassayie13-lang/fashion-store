import "server-only";
import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/db";
import { brand } from "@/config/brand";
import type { InitiateArgs, PaymentProvider, VerifyResult } from "./types";

/**
 * Development-only provider. It keeps its own record (MockPaymentSession) exactly like a
 * real gateway would, so the rest of the system must verify against it server-side.
 * Disabled automatically in production unless PAYMENTS_MOCK_ENABLED is explicitly "true".
 */
export const mockProvider: PaymentProvider = {
  method: "MOCK",
  label: "Test payment (development)",
  description: "Simulates an online payment. Not available in production.",
  isEnabled() {
    if (process.env.PAYMENTS_MOCK_ENABLED !== "true") return false;
    // A production build only allows it with an explicit second flag (used by automated tests).
    if (process.env.NODE_ENV === "production") return process.env.PAYMENTS_MOCK_ALLOW_IN_PRODUCTION === "true";
    return true;
  },
  async initiate(args: InitiateArgs) {
    await prisma.mockPaymentSession.create({ data: { reference: args.reference, amountCents: args.amountCents } });
    return { checkoutUrl: `${brand.siteUrl}/payments/mock/${encodeURIComponent(args.reference)}`, providerReference: `mock_${args.reference}` };
  },
  async verify(reference: string): Promise<VerifyResult> {
    const s = await prisma.mockPaymentSession.findUnique({ where: { reference } });
    if (!s) return { status: "FAILED", failureReason: "Unknown payment reference." };
    if (s.status === "success")
      return { status: "SUCCEEDED", amountCents: s.amountCents, currency: "ETB", providerReference: `mock_${reference}` };
    if (s.status === "failed") return { status: "FAILED", failureReason: "The test payment was declined." };
    return { status: "PENDING" };
  },
  async parseWebhook(request: Request, rawBody: string) {
    // The mock "gateway" signs its callbacks with a shared development secret.
    const secret = process.env.MOCK_WEBHOOK_SECRET || "mock-dev-secret";
    const given = Buffer.from(request.headers.get("x-mock-signature") ?? "");
    const expected = Buffer.from(secret);
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
    try {
      const body = JSON.parse(rawBody) as { event_id?: string; reference?: string };
      if (!body.event_id || !body.reference) return null;
      return { eventKey: `MOCK:${body.event_id}`, reference: body.reference, payload: body };
    } catch {
      return null;
    }
  },
};
