import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { brand } from "@/config/brand";
import { ACCESSORY_CATEGORIES, getOutfit, getProductPage } from "@/server/catalog";
import { DEMO_COPY, isDemoMode } from "@/config/demo";
import { getCurrentUser } from "@/lib/auth/session";
import { getSettings } from "@/server/settings";
import { wishlistIds } from "@/server/wishlist";
import { formatDate } from "@/lib/format";
import { PurchasePanel, SizeTable } from "@/components/store/purchase-panel";
import { OutfitItem } from "@/components/store/outfit-item";
import { ProductRail } from "@/components/store/product-card";
import { WishlistButton } from "@/components/store/wishlist-button";
import { ReviewForm } from "@/components/store/review-form";
import { Breadcrumbs, Price, Stars } from "@/components/ui/misc";
import { CashIcon, ExchangeIcon, TruckIcon } from "@/components/ui/icons";

type Props = PageProps<"/products/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductPage((await params).slug);
  if (!p) return { title: "Product not found" };
  const description = p.seoDescription || p.description.slice(0, 160);
  return {
    title: p.seoTitle || p.name,
    description,
    alternates: { canonical: `/products/${p.slug}` },
    // Concept products are fictional: never offer them to search engines.
    ...(p.isSample ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      title: p.seoTitle || p.name,
      description,
      type: "website",
      url: `/products/${p.slug}`,
      images: p.images.slice(0, 1).map((i) => ({ url: i.url, alt: i.alt || p.name })),
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const p = await getProductPage(slug);
  if (!p) notFound();

  const [outfit, user, settings, wish] = await Promise.all([getOutfit(p.id), getCurrentUser(), getSettings(), wishlistIds()]);

  let canReview = false;
  if (user) {
    const [bought, reviewed] = await Promise.all([
      prisma.orderItem.findFirst({ where: { productId: p.id, order: { userId: user.id, status: { in: ["DELIVERED", "RETURN_REQUESTED"] } } }, select: { id: true } }),
      prisma.review.findUnique({ where: { userId_productId: { userId: user.id, productId: p.id } }, select: { id: true } }),
    ]);
    canReview = !!bought && !reviewed;
  }

  const demo = isDemoMode();
  const isAccessory = ACCESSORY_CATEGORIES.includes(p.category.slug);
  const deptPath = isAccessory ? "/accessories" : p.gender === "MEN" ? "/men" : "/women";
  const deptLabel = isAccessory ? "Accessories" : p.gender === "MEN" ? "Men" : "Women";
  const inStock = p.variants.some((v) => v.available > 0);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description,
    image: p.images.map((i) => new URL(i.url, brand.siteUrl).toString()),
    category: p.category.name,
    brand: { "@type": "Brand", name: brand.name },
    // No offer for concept products: they cannot be bought.
    ...(p.isSample ? {} : { offers: {
      "@type": "Offer",
      priceCurrency: "ETB",
      price: (p.priceCents / 100).toFixed(2),
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: new URL(`/products/${p.slug}`, brand.siteUrl).toString(),
    } }),
    ...(p.rating ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating.average.toFixed(1), reviewCount: p.rating.count } } : {}),
  };

  return (
    <div className="mx-auto max-w-screen-2xl px-0 pb-28 pt-0 lg:px-10 lg:pb-8 lg:pt-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="hidden lg:block">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: deptLabel, href: deptPath },
            { label: p.category.name, href: `${deptPath}/${p.category.slug}` },
            { label: p.name },
          ]}
        />
      </div>

      <div className="grid gap-8 lg:mt-8 lg:grid-cols-12 lg:gap-16">
        {/* Gallery: swipe on mobile, two-column grid on desktop */}
        <section aria-label="Product images" className="lg:col-span-7">
          {p.images.length > 0 ? (
            <ul className="rail flex overflow-x-auto lg:grid lg:grid-cols-2 lg:gap-3 lg:overflow-visible">
              {p.images.map((img, i) => (
                <li key={img.url} className="relative aspect-[3/4] w-full shrink-0 bg-stone lg:w-auto">
                  <Image
                    src={img.url}
                    alt={img.alt || `${p.name}, image ${i + 1} of ${p.images.length}`}
                    fill
                    preload={i === 0}
                    fetchPriority={i === 0 ? "high" : "auto"}
                    unoptimized={img.url.endsWith(".svg")}
                    sizes="(min-width:1024px) 30vw, 100vw"
                    className="object-cover"
                  />
                  <span className="absolute bottom-3 right-3 bg-paper/90 px-2 py-0.5 text-[0.7rem] tabular-nums lg:hidden">
                    {i + 1} / {p.images.length}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="grid aspect-[3/4] place-items-center bg-stone">
              <span className="caps text-[0.62rem] text-muted">Image coming soon</span>
            </div>
          )}
        </section>

        {/* Purchase column */}
        <section id="purchase" aria-labelledby="product-title" className="px-4 lg:col-span-5 lg:px-0">
          <div className="lg:sticky lg:top-32">
            <p className="eyebrow text-accent">
              {p.isSample ? `${DEMO_COPY.productLabel} · ` : ""}
              {p.category.name}
            </p>
            <h1 id="product-title" className="display mt-3 text-[2.4rem] leading-[1.05] lg:text-5xl">
              {p.name}
            </h1>
            <div className="mt-4 flex items-center gap-4">
              <Price cents={p.priceCents} className="text-lg text-ink-soft" />
              {p.rating && (
                <a href="#reviews" className="flex items-center gap-1.5 text-xs text-muted hover:underline">
                  <Stars rating={p.rating.average} /> {p.rating.count} {p.rating.count === 1 ? "review" : "reviews"}
                </a>
              )}
            </div>

            <PurchasePanel
              name={p.name}
              priceCents={p.priceCents}
              variants={p.variants}
              measurements={p.measurementTable}
              fitDescription={p.fitDescription}
              sizeGuide={!isAccessory}
              demo={demo}
              conceptNote={p.isSample ? DEMO_COPY.productNote : undefined}
            />

            <div className="mt-3">
              <WishlistButton productId={p.id} active={wish.has(p.id)} back={`/products/${p.slug}`} name={p.name} variant="full" />
            </div>

            <ul className="mt-8 space-y-3 border-y border-line py-5 text-sm">
              {demo && (
                <li className="flex gap-3 text-ink-soft">
                  <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-accent" />
                  <span>{DEMO_COPY.checkout}</span>
                </li>
              )}
              <li className="flex gap-3">
                <TruckIcon width={20} height={20} className="shrink-0 text-ink-soft" />
                <span>Delivery across Addis Ababa. The fee and timing for your area are shown at checkout before you pay.</span>
              </li>
              {settings.cashOnDeliveryEnabled && (
                <li className="flex gap-3">
                  <CashIcon width={20} height={20} className="shrink-0 text-ink-soft" />
                  <span>Pay on delivery in cash or by mobile money.</span>
                </li>
              )}
              {settings.exchangesEnabled && (
                <li className="flex gap-3">
                  <ExchangeIcon width={20} height={20} className="shrink-0 text-ink-soft" />
                  <span>
                    Exchange within {settings.returnWindowDays} days of delivery.{" "}
                    <Link href="/pages/returns" className="underline underline-offset-4">
                      Conditions
                    </Link>
                  </span>
                </li>
              )}
            </ul>

            <div className="divide-y divide-line border-b border-line">
              <Accordion title="Description" open>
                <p className="whitespace-pre-line">{p.description}</p>
                {p.isSample && <p className="mt-3 text-xs text-muted">Concept piece. The photograph is illustrative stock photography; the item pictured is not for sale.</p>}
              </Accordion>
              {isAccessory ? (
                <Accordion title="Details & dimensions">{p.fitDescription && <p>{p.fitDescription}</p>}</Accordion>
              ) : (
                <Accordion title="Size & fit">
                  {p.fitDescription && <p className="mb-4">{p.fitDescription}</p>}
                  <SizeTable table={p.measurementTable} />
                  {demo && p.measurementTable && <p className="mt-3 text-xs text-muted">Sample measurements for demonstration.</p>}
                </Accordion>
              )}
              <Accordion title="Material & care">
                {p.material && (
                  <p>
                    <span className="font-semibold text-ink">Material:</span> {p.material}
                  </p>
                )}
                {p.careInstructions && (
                  <p className="mt-2 whitespace-pre-line">
                    <span className="font-semibold text-ink">Care:</span> {p.careInstructions}
                  </p>
                )}
              </Accordion>
              <Accordion title="Delivery & exchanges">
                <p>
                  We currently deliver within Addis Ababa. Delivery fees and estimated timing depend on your area and are confirmed
                  at checkout.{" "}
                  <Link href="/pages/shipping" className="underline underline-offset-4">
                    Delivery information
                  </Link>
                </p>
                <p className="mt-2">
                  {settings.exchangesEnabled
                    ? `You can request an exchange from your account within ${settings.returnWindowDays} days of delivery.`
                    : "Please contact us about returns."}{" "}
                  <Link href="/pages/returns" className="underline underline-offset-4">
                    Returns & exchanges policy
                  </Link>
                </p>
              </Accordion>
            </div>
          </div>
        </section>
      </div>

      {outfit.length > 0 && (
        <section className="mt-20 px-5 lg:px-0" aria-labelledby="look-title">
          <p className="eyebrow text-muted">Styled by our team</p>
          <h2 id="look-title" className="display mt-2 text-3xl">
            Complete the look
          </h2>
          <ul className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {outfit.map((o) => (
              <li key={o.id}>
                <OutfitItem product={o} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="reviews" className="mt-20 px-5 lg:px-0" aria-labelledby="reviews-title">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 id="reviews-title" className="display text-3xl">
              Reviews
            </h2>
            {p.rating ? (
              <div className="mt-4 flex items-center gap-3">
                <span className="display text-5xl">{p.rating.average.toFixed(1)}</span>
                <div>
                  <Stars rating={p.rating.average} size="md" />
                  <p className="mt-1 text-xs text-muted">
                    {p.rating.count} verified {p.rating.count === 1 ? "review" : "reviews"}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted">No reviews yet. Reviews come only from customers who received this product.</p>
            )}
            {canReview && (
              <div className="mt-8">
                <ReviewForm productId={p.id} sizes={[...new Set(p.variants.map((v) => v.size))]} />
              </div>
            )}
          </div>
          <ul className="space-y-8 lg:col-span-8">
            {p.reviews.map((r) => (
              <li key={r.id} className="border-b border-line pb-8">
                <div className="flex items-center justify-between gap-4">
                  <Stars rating={r.rating} />
                  <time className="text-xs text-muted" dateTime={r.createdAt.toISOString()}>
                    {formatDate(r.createdAt)}
                  </time>
                </div>
                {r.title && <p className="mt-3 font-semibold">{r.title}</p>}
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">{r.body}</p>
                <p className="mt-3 text-xs text-muted">
                  {r.author} · Verified purchase{r.sizeWorn ? ` · Size worn: ${r.sizeWorn}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {p.related.length > 0 && (
        <section className="mt-20 px-5 lg:px-0" aria-labelledby="related-title">
          <h2 id="related-title" className="display mb-7 text-3xl">
            You may also like
          </h2>
          <ProductRail products={p.related} wishlist={wish} back={`/products/${p.slug}`} />
        </section>
      )}
    </div>
  );
}

function Accordion({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group py-4">
      <summary className="caps flex items-center justify-between text-[0.68rem]">
        {title}
        <span aria-hidden="true" className="text-lg leading-none transition-transform group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="pt-4 text-sm leading-relaxed text-ink-soft">{children}</div>
    </details>
  );
}
