import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCartSummary } from "@/server/cart";
import { getSettings } from "@/server/settings";
import { removeCartItem, removeDiscountCode, updateCartQuantity } from "../actions/cart";
import { DiscountForm } from "@/components/store/discount-form";
import { ProductImageFrame } from "@/components/store/product-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, Price } from "@/components/ui/misc";
import { DEMO_COPY, isDemoMode } from "@/config/demo";
import { MinusIcon, PlusIcon } from "@/components/ui/icons";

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
      <div className="mx-auto max-w-screen-2xl px-5 lg:px-10">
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
    <div className="mx-auto max-w-screen-2xl px-5 pt-10 lg:px-10 lg:pt-14">
      <h1 className="display text-5xl">
        Your bag <span className="text-2xl text-muted">({cart.itemCount})</span>
      </h1>
      {isDemoMode() && <p className="mt-4 max-w-2xl text-sm text-muted">{DEMO_COPY.checkout}</p>}

      <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-16">
        <ul className="divide-y divide-line border-y border-line lg:col-span-8">
          {cart.lines.map((l) => (
            <li key={l.id} className="flex gap-4 py-5 sm:gap-6">
              <Link href={`/products/${l.slug}`} className="w-24 shrink-0 sm:w-32">
                <ProductImageFrame src={l.image?.url} alt={l.image?.alt || l.name} sizes="8rem" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex justify-between gap-4">
                  <div>
                    <Link href={`/products/${l.slug}`} className="display text-xl leading-tight hover:text-accent">
                      {l.name}
                    </Link>
                    <p className="mt-1 text-xs text-muted">
                      {l.color} · Size {l.size}
                    </p>
                  </div>
                  <Price cents={l.lineTotalCents} className="text-sm font-semibold" />
                </div>
                <p className="mt-1 text-xs text-muted">
                  <Price cents={l.unitPriceCents} /> each
                </p>
                {l.issue && (
                  <p role="alert" className="mt-2 text-xs font-medium text-danger">
                    {l.issue}
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between pt-4">
                  <div className="flex items-center border border-line" aria-label={`Quantity for ${l.name}`}>
                    <form action={updateCartQuantity}>
                      <input type="hidden" name="itemId" value={l.id} />
                      <input type="hidden" name="quantity" value={l.quantity - 1} />
                      <button type="submit" aria-label="Decrease quantity" className="grid size-9 place-items-center hover:bg-stone">
                        <MinusIcon width={14} height={14} />
                      </button>
                    </form>
                    <span className="w-8 text-center text-sm tabular-nums" aria-live="polite">
                      {l.quantity}
                    </span>
                    <form action={updateCartQuantity}>
                      <input type="hidden" name="itemId" value={l.id} />
                      <input type="hidden" name="quantity" value={Math.min(l.quantity + 1, Math.max(l.available, l.quantity))} />
                      <button
                        type="submit"
                        aria-label="Increase quantity"
                        disabled={l.quantity >= l.available || l.quantity >= 10}
                        className="grid size-9 place-items-center hover:bg-stone disabled:opacity-30"
                      >
                        <PlusIcon width={14} height={14} />
                      </button>
                    </form>
                  </div>
                  <form action={removeCartItem}>
                    <input type="hidden" name="itemId" value={l.id} />
                    <button type="submit" className="text-xs underline underline-offset-4 hover:text-danger">
                      Remove
                    </button>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="lg:col-span-4" aria-label="Order summary">
          <div className="space-y-5 bg-surface p-6 lg:sticky lg:top-32">
            <h2 className="caps text-[0.68rem]">Order summary</h2>

            <DiscountForm applied={cart.discountCode} message={cart.discountMessage} onRemove={removeDiscountCode} />

            <form method="get" action="/cart" className="space-y-1.5">
              <label htmlFor="zone" className="block text-xs text-muted">
                Estimate delivery for
              </label>
              <div className="flex gap-2">
                <select id="zone" name="zone" defaultValue={zoneId ?? ""} className="h-10 min-w-0 flex-1 border border-line bg-surface px-2 text-sm">
                  <option value="">Choose your area</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}, {z.city}
                    </option>
                  ))}
                </select>
                <button type="submit" className="h-10 border border-ink px-3 text-xs font-semibold uppercase">
                  Update
                </button>
              </div>
            </form>

            <dl className="space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd>
                  <Price cents={cart.subtotalCents} />
                </dd>
              </div>
              {cart.discountCents > 0 && (
                <div className="flex justify-between text-success">
                  <dt>Discount ({cart.discountCode})</dt>
                  <dd>
                    −<Price cents={cart.discountCents} />
                  </dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt>Delivery</dt>
                <dd>{cart.deliveryFeeCents == null ? <span className="text-muted">Calculated at checkout</span> : cart.deliveryFeeCents === 0 ? "Free" : <Price cents={cart.deliveryFeeCents} />}</dd>
              </div>
              {zone?.estimate && cart.deliveryFeeCents != null && <p className="text-right text-xs text-muted">{zone.estimate}</p>}
              <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
                <dt>Total</dt>
                <dd>
                  <Price cents={cart.totalCents} />
                </dd>
              </div>
            </dl>

            {cart.hasIssues ? (
              <p role="alert" className="bg-danger-soft px-4 py-3 text-sm text-danger">
                Please update the highlighted items before checking out.
              </p>
            ) : (
              <ButtonLink href="/checkout" size="lg" className="w-full">
                Checkout
              </ButtonLink>
            )}
            <ul className="space-y-1.5 text-xs text-muted">
              {settings.cashOnDeliveryEnabled && <li>Pay on delivery available.</li>}
              {settings.exchangesEnabled && <li>Exchanges within {settings.returnWindowDays} days of delivery.</li>}
              <li>Items in your bag are not reserved until you place your order.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
