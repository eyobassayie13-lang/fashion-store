import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { sizeText } from "@/lib/format";
import { getCartSummary } from "@/server/cart";
import { getSettings } from "@/server/settings";
import { removeDiscountCode } from "../actions/cart";
import { QuantityControl, RemoveLine } from "@/components/store/bag-line";
import { DiscountForm } from "@/components/store/discount-form";
import { ProductImageFrame } from "@/components/store/product-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, Price } from "@/components/ui/misc";
import { DEMO_COPY, isDemoMode } from "@/config/demo";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default async function CartPage({ searchParams }: PageProps<"/cart">) {
  const sp = await searchParams;
  const zoneId = typeof sp.zone === "string" ? sp.zone : null;
  const [cart, zones, settings] = await Promise.all([
    getCartSummary({ deliveryZoneId: zoneId }),
    prisma.deliveryZone.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    getSettings(),
  ]);

  if (cart.lines.length === 0) {
    return (
      <div className="bg-mist">
        <EmptyState
          level={1}
          title="Your bag is empty"
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <ButtonLink href="/women">Shop women</ButtonLink>
              <ButtonLink href="/men" variant="outline">
                Shop men
              </ButtonLink>
              <ButtonLink href="/accessories" variant="outline">
                Accessories
              </ButtonLink>
            </div>
          }
        >
          Items you add will be kept here. Sign in to see a bag you started on another device.
        </EmptyState>
      </div>
    );
  }

  const zone = zones.find((z) => z.id === zoneId);

  return (
    <div className="lg:grid lg:min-h-[calc(100svh-7rem)] lg:grid-cols-[minmax(0,1fr)_30rem]">
      <div className="px-5 pb-8 pt-6 lg:px-10 lg:pt-10">
        <h1 className="display display-xl">
          Your bag <span className="tabular-nums">({cart.itemCount})</span>
        </h1>
        {isDemoMode() && <p className="mt-4 max-w-2xl rounded-2xl bg-warning-soft px-4 py-3">{DEMO_COPY.checkout}</p>}
        <ul className="mt-6 divide-y divide-line">
          {cart.lines.map((l) => (
            <li key={l.id} className="flex gap-4 py-5 sm:gap-6">
              <Link href={`/products/${l.slug}`} tabIndex={-1} aria-hidden="true" className="w-28 shrink-0 sm:w-36">
                <ProductImageFrame src={l.image?.url} alt="" sizes="9rem" className="rounded-2xl" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex flex-wrap justify-between gap-x-4">
                  <Link href={`/products/${l.slug}`} className="display display-s hover:text-brand">
                    {l.name}
                  </Link>
                  <Price cents={l.lineTotalCents} className="text-lg font-semibold" />
                </div>
                <p className="mt-1 text-ink-soft">
                  {l.color}, {sizeText(l.size)}
                  {l.quantity > 1 && (
                    <>
                      , <Price cents={l.unitPriceCents} /> each
                    </>
                  )}
                </p>
                {l.issue && (
                  <p role="alert" className="mt-2 font-semibold text-danger">
                    {l.issue}
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between pt-4">
                  <QuantityControl line={l} />
                  <RemoveLine line={l} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <aside className="on-ink" aria-label="Order summary">
        <div className="flex flex-col gap-6 px-5 py-8 lg:sticky lg:top-19 lg:px-8">
          <DiscountForm applied={cart.discountCode} message={cart.discountMessage} onRemove={removeDiscountCode} />

          <form method="get" action="/cart">
            <label htmlFor="zone" className="mb-1.5 block font-semibold">
              Estimate delivery for
            </label>
            <div className="flex gap-2">
              <select id="zone" name="zone" defaultValue={zoneId ?? ""} className="h-13 min-w-0 flex-1 rounded-2xl border-2 border-line bg-surface px-3">
                <option value="">Choose your area</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}, {z.city}
                  </option>
                ))}
              </select>
              <button type="submit" className="h-13 rounded-2xl border-2 border-line px-4 font-semibold hover:border-ink">
                Update
              </button>
            </div>
          </form>

          <dl className="flex flex-col gap-2 text-lg">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>
                <Price cents={cart.subtotalCents} />
              </dd>
            </div>
            {cart.discountCents > 0 && (
              <div className="flex justify-between text-brand">
                <dt>Discount ({cart.discountCode})</dt>
                <dd>
                  −<Price cents={cart.discountCents} />
                </dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt>Delivery</dt>
              <dd>{cart.deliveryFeeCents == null ? <span className="text-muted-foreground">Added at checkout</span> : cart.deliveryFeeCents === 0 ? "Free" : <Price cents={cart.deliveryFeeCents} />}</dd>
            </div>
            {zone?.estimate && cart.deliveryFeeCents != null && <div className="text-right text-base text-muted-foreground">{zone.estimate}</div>}
            <div className="mt-3 flex items-baseline justify-between">
              <dt>Total</dt>
              <dd>
                <Price cents={cart.totalCents} className="display display-m" />
              </dd>
            </div>
          </dl>

          {cart.hasIssues ? (
            <p role="alert" className="rounded-2xl bg-[#ffe4df] px-4 py-3 font-semibold text-[#b3211b]">
              Please update the highlighted items before checking out.
            </p>
          ) : (
            <ButtonLink href="/checkout" size="lg" className="w-full">
              Checkout
            </ButtonLink>
          )}
          <ul className="flex flex-col gap-1 text-muted-foreground">
            {settings.cashOnDeliveryEnabled && <li>Pay on delivery available.</li>}
            {settings.exchangesEnabled && <li>Exchanges within {settings.returnWindowDays} days of delivery.</li>}
            <li>Items in your bag are not reserved until you place your order.</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
