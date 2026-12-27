import "server-only";
import { PaymentConfigurationError, type OnlineMethod, type PaymentProvider } from "./types";

/**
 * Chapa and ArifPay are prepared but intentionally NOT implemented yet: no official API
 * documentation or credentials were available when this MVP was built, and guessing
 * endpoints, payload formats or signature schemes would be unsafe.
 *
 * To enable one, implement initiate / verify / parseWebhook from the provider's official
 * documentation (see docs/PAYMENTS.md for the checklist) and make isEnabled() return true
 * when its credentials are present. Everything else (order flow, idempotency, duplicate
 * callback protection, verification before marking paid) is already provider-agnostic.
 */
function unconfiguredProvider(method: OnlineMethod, label: string, envVars: string[]): PaymentProvider {
  const notReady = () =>
    new PaymentConfigurationError(
      `${label} is not configured. Implement the provider from its official documentation and set ${envVars.join(", ")}.`,
    );
  return {
    method,
    label,
    description: `${label} — not yet available.`,
    isEnabled: () => false,
    initiate: async () => {
      throw notReady();
    },
    verify: async () => {
      throw notReady();
    },
    parseWebhook: async () => null,
  };
}

export const chapaProvider = unconfiguredProvider("CHAPA", "Chapa", ["CHAPA_SECRET_KEY", "CHAPA_WEBHOOK_SECRET"]);
export const arifpayProvider = unconfiguredProvider("ARIFPAY", "ArifPay", ["ARIFPAY_API_KEY"]);
