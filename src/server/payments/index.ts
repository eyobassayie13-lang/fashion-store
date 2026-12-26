import "server-only";
import { mockProvider } from "./mock";
import { arifpayProvider, chapaProvider } from "./unconfigured";
import type { OnlineMethod, PaymentProvider } from "./types";
import { isDemoMode } from "@/config/demo";

const providers: Record<OnlineMethod, PaymentProvider> = {
  MOCK: mockProvider,
  CHAPA: chapaProvider,
  ARIFPAY: arifpayProvider,
};

export function getProvider(method: string): PaymentProvider | null {
  return (providers as Record<string, PaymentProvider | undefined>)[method] ?? null;
}

/** A provider may take payments: it is configured, and real providers are never used in demo mode. */
export function isProviderUsable(p: PaymentProvider): boolean {
  return p.isEnabled() && (!isDemoMode() || p.method === "MOCK");
}

export function enabledOnlineProviders(): PaymentProvider[] {
  return Object.values(providers).filter(isProviderUsable);
}

export type CheckoutPaymentOption = { method: string; label: string; description: string };

/** Options offered at checkout, given the admin's store settings. */
export function paymentOptions(settings: { cashOnDeliveryEnabled: boolean; onlinePaymentEnabled: boolean }): CheckoutPaymentOption[] {
  const out: CheckoutPaymentOption[] = [];
  if (settings.cashOnDeliveryEnabled) {
    out.push(
      isDemoMode()
        ? { method: "CASH_ON_DELIVERY", label: "Sandbox order", description: "Demonstration only: no payment is taken and nothing is delivered." }
        : { method: "CASH_ON_DELIVERY", label: "Pay on delivery", description: "Pay in cash or by mobile money when your order arrives." },
    );
  }
  if (settings.onlinePaymentEnabled) {
    for (const p of enabledOnlineProviders()) out.push({ method: p.method, label: p.label, description: p.description });
  }
  return out;
}
