export type OnlineMethod = "MOCK" | "CHAPA" | "ARIFPAY";

export type InitiateArgs = {
  reference: string; // our unique payment reference (sent to the provider as its transaction reference)
  amountCents: number;
  currency: "ETB";
  orderNumber: string;
  customer: { name: string; phone: string; email: string | null };
  returnUrl: string; // where the provider sends the customer back to (NOT proof of payment)
  callbackUrl: string; // server-to-server webhook URL
};

export type InitiateResult = { checkoutUrl: string; providerReference?: string | null };

export type VerifyResult = {
  status: "SUCCEEDED" | "FAILED" | "PENDING";
  amountCents?: number;
  currency?: string;
  providerReference?: string | null;
  failureReason?: string | null;
  raw?: unknown;
};

export type WebhookResult = {
  /** Unique id for this delivery, used to ignore duplicates. */
  eventKey: string;
  reference: string;
  payload: unknown;
} | null;

export interface PaymentProvider {
  method: OnlineMethod;
  label: string;
  description: string;
  isEnabled(): boolean;
  initiate(args: InitiateArgs): Promise<InitiateResult>;
  /** Asks the provider directly for the payment state. This is the ONLY source of truth for "paid". */
  verify(reference: string): Promise<VerifyResult>;
  /** Authenticates and parses a webhook. Must return null for anything it cannot authenticate. */
  parseWebhook(request: Request, rawBody: string): Promise<WebhookResult>;
}

export class PaymentConfigurationError extends Error {}
