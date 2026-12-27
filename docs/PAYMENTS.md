# Payments

## What exists

| Method | Status |
| --- | --- |
| Pay on delivery (cash or mobile money to the courier) | Working; turned on and off in Admin → Settings. The order is marked paid when the admin marks it delivered and ticks "cash collected". |
| Mock provider (`MOCK`) | Working, **development and automated tests only**. It is disabled unless `PAYMENTS_MOCK_ENABLED=true`, and in a production build it also needs `PAYMENTS_MOCK_ALLOW_IN_PRODUCTION=true`. It simulates a hosted payment page at `/payments/mock/[reference]`. |
| Chapa | **Prepared, not implemented.** `src/server/payments/unconfigured.ts` reports it as disabled and throws if called. |
| ArifPay | **Prepared, not implemented.** Same as Chapa. |

No request formats, endpoints, signature schemes or callback fields were invented for Chapa or ArifPay. They must be implemented from the providers' official, current documentation and tested in their sandboxes.

## How online payment flows (provider-independent)

1. `placeOrder` creates the order (PENDING_PAYMENT) and reserves stock.
2. `startOnlinePayment` creates a `Payment` row with our own unique `reference` and calls `provider.initiate()`, which returns a hosted checkout URL. The order moves to PAYMENT_PENDING.
3. The customer pays on the provider's page. **No card or wallet details ever reach our servers.**
4. The customer comes back to `/checkout/return?reference=…`. This page proves nothing on its own: it calls `confirmPayment(reference)`.
5. The provider may also call `/api/payments/webhook/<provider>`. The route authenticates the call with `provider.parseWebhook()` and stores the event under a unique `eventKey`, so duplicates are ignored. It then calls `confirmPayment(reference)` as well.
6. `confirmPayment` asks the provider for the real status with `provider.verify(reference)`:
   - **Pending:** nothing changes.
   - **Failed:** the payment is marked FAILED and the order goes back to PENDING_PAYMENT, where the customer can use "Pay now" to retry.
   - **Succeeded:** the amount and currency must match what we asked for. A mismatch adds an admin note and does **not** mark the order paid. The payment is applied with a conditional update, so concurrent return-page and webhook calls apply it only once. The order then moves to PAID.
   - **Succeeded after the order was cancelled:** an admin note is added saying a refund is required.
7. Unpaid online orders are cancelled after `unpaidOrderTimeoutMinutes`, and their stock is released. Pending payments are re-verified first.

Refunds are recorded by the admin on the order (amount, method, reference). The system does not send money.

## Adding Chapa or ArifPay

Implement the `PaymentProvider` interface (`src/server/payments/types.ts`) in a new file and register it in `src/server/payments/index.ts`:

- `isEnabled()`: true only when the required credentials are present.
- `initiate({ reference, amountCents, currency, customer, returnUrl, callbackUrl })` → `{ checkoutUrl, providerReference }`.
- `verify(reference)` → `{ status: "SUCCEEDED" | "FAILED" | "PENDING", amountCents, currency, providerReference }`. This must call the provider's server-side verification API, never trust a redirect parameter.
- `parseWebhook(request, rawBody)` → `{ eventKey, reference, payload }`, or `null` if the signature is invalid.

### Information needed from the business before implementation

- [ ] A merchant account approved for production with the chosen provider(s), plus sandbox access.
- [ ] Secret and public keys, and the webhook signing secret. Store them only in server environment variables (`CHAPA_SECRET_KEY`, `CHAPA_WEBHOOK_SECRET`, `ARIFPAY_API_KEY`), never in the repository.
- [ ] Official documentation for these four things:
  - the initialise or checkout endpoint;
  - the server-side verify endpoint;
  - webhook signature verification;
  - allowed callback and return URL formats.
- [ ] Which payment methods to offer (telebirr, CBE Birr, cards, etc.) and any fees.
- [ ] The refund process: through the provider's dashboard or API.
- [ ] The production domain over HTTPS, registered with the provider for callbacks.

### Testing a new provider

1. Unit-test the mapping of provider responses to `VerifyResult`.
2. Test in the sandbox:
   - success, failure and cancellation;
   - a duplicated webhook;
   - a webhook that arrives before the customer returns;
   - an amount mismatch.
3. Confirm that an order is never PAID unless `verify` returned SUCCEEDED for the right amount.
