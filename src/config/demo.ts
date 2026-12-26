/**
 * Demo mode: a presentation storefront with concept products and sandbox orders.
 *
 * Set DEMO_MODE=true (server environment, read at request time, so no rebuild is needed).
 * While it is on:
 *  - concept products (Product.isSample) are visible and can be ordered;
 *  - every order is a sandbox order (Order.isDemo) that is never counted as a real sale,
 *    revenue or supplier payout;
 *  - real payment providers are switched off; only pay-on-delivery (shown as a sandbox
 *    order) and the development mock provider (if separately enabled) are offered;
 *  - a notice explains the demonstration on every storefront and admin page.
 * While it is off, concept products are hidden and cannot be bought, and demo orders
 * stay excluded from every report.
 */
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

export const DEMO_COPY = {
  banner: "Demonstration store. Pieces shown are concept samples; orders are sandbox only and are not fulfilled.",
  productLabel: "Concept piece",
  productNote: "This is a concept sample for demonstration. It is not available to buy; adding it to your bag creates a sandbox order only.",
  checkout: "Sandbox checkout: no payment is taken and nothing will be delivered. Please do not enter real personal details.",
  admin: "Demo mode: catalogue and figures show concept products and sandbox orders only. Real sales are reported only with demo mode off.",
} as const;
