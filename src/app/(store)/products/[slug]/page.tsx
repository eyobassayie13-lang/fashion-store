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
import { OutfitPicker } from "@/components/store/outfit-picker";
import { ProductRail } from "@/components/store/product-card";
import { WishlistButton } from "@/components/store/wishlist-button";
import { ReviewForm } from "@/components/store/review-form";
import { Badge, Breadcrumbs, Price, Stars } from "@/components/ui/misc";
import { CashIcon, ExchangeIcon, InfoIcon, PlusIcon, TruckIcon } from "@/components/ui/icons";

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
  const wearWith = outfit.filter((o) => o.inStock);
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
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(26rem,34%)]">
        {/* Photos: swipe on phones, edge-to-edge grid on computers */}
        <section aria-label="Product images" className="lg:sticky lg:top-19 lg:self-start">
          {p.images.length > 0 ? (
            <ul className={`rail flex gap-0.5 overflow-x-auto lg:grid lg:overflow-visible ${p.images.length > 1 ? "lg:grid-cols-2" : ""}`}>
              {p.images.map((img, i) => (
                <li
                  key={img.url}
                  className={`relative aspect-[4/5] shrink-0 bg-stone lg:aspect-[3/4] lg:w-auto ${p.images.length > 1 ? "w-[92%]" : "w-full"} ${p.images.length % 2 && i === 0 && p.images.length > 1 ? "lg:col-span-2 lg:aspect-[5/6]" : ""}`}
                >
                  <Image
                    src={img.url}
                    alt={img.alt || `${p.name}, image ${i + 1} of ${p.images.length}`}
                    fill
                    preload={i === 0}
                    fetchPriority={i === 0 ? "high" : "auto"}
                    unoptimized={img.url.endsWith(".svg")}
                    sizes="(min-width:1024px) 66vw, 100vw"
                    className="object-cover object-top"
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="grid aspect-[4/5] place-items-center bg-stone text-ink-soft">Image coming soon</div>
          )}
        </section>

        {/* Purchase column */}
        <section id="purchase" aria-labelledby="product-title" className="px-5 pt-5 lg:px-8 lg:pt-8">
          <div>
            <Breadcrumbs items={[{ label: deptLabel, href: deptPath }, { label: p.category.name, href: `${deptPath}/${p.category.slug}` }]} />
            <h1 id="product-title" className="display display-l mt-3">
              {p.name}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <Price cents={p.priceCents} className="text-2xl font-semibold" />
              {p.isSample && <Badge tone="warning">{DEMO_COPY.productLabel}</Badge>}
              {p.rating && (
                <a href="#reviews" className="link-quiet flex items-center gap-1.5">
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

            <ul className="mt-7 flex flex-col gap-3 rounded-2xl bg-stone p-5">
              {demo && (
                <li className="flex gap-3">
                  <InfoIcon size={22} aria-hidden="true" className="shrink-0" />
                  <span>{DEMO_COPY.checkout}</span>
                </li>
              )}
              <li className="flex gap-3">
                <TruckIcon size={22} aria-hidden="true" className="shrink-0" />
                <span>Delivery across Addis Ababa. The fee and timing for your area are shown at checkout before you pay.</span>
              </li>
              {settings.cashOnDeliveryEnabled && (
                <li className="flex gap-3">
                  <CashIcon size={22} aria-hidden="true" className="shrink-0" />
                  <span>Pay on delivery in cash or by mobile money.</span>
                </li>
              )}
              {settings.exchangesEnabled && (
                <li className="flex gap-3">
                  <ExchangeIcon size={22} aria-hidden="true" className="shrink-0" />
                  <span>
                    Exchange within {settings.returnWindowDays} days of delivery.{" "}
                    <Link href="/pages/returns" className="underline underline-offset-4">
                      Conditions
                    </Link>
                  </span>
                </li>
              )}
            </ul>

            <div className="mt-4 divide-y divide-line">
              <Accordion title="Description" open>
                <p className="whitespace-pre-line">{p.description}</p>
                {p.isSample && <p className="mt-3 text-[0.9375rem] text-muted-foreground">Concept piece. The photograph is illustrative stock photography; the item pictured is not for sale.</p>}
              </Accordion>
              {isAccessory ? (
                <Accordion title="Details & dimensions">{p.fitDescription && <p>{p.fitDescription}</p>}</Accordion>
              ) : (
                <Accordion title="Size & fit">
                  {p.fitDescription && <p className="mb-4">{p.fitDescription}</p>}
                  <SizeTable table={p.measurementTable} />
                  {demo && p.measurementTable && <p className="mt-3 text-[0.9375rem] text-muted-foreground">Sample measurements for demonstration.</p>}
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

      {wearWith.length > 0 && (
        <section id="look" className="mt-14 bg-fog lg:mt-24 lg:grid lg:grid-cols-2" aria-labelledby="look-title">
          <div className="px-5 pb-6 pt-8 lg:px-10 lg:py-16">
            <h2 id="look-title" className="display display-xl">
              Wear it with
            </h2>
            <p className="mt-4 max-w-sm text-lg">Pieces our team chose for the {p.name}. Pick your sizes and add them together.</p>
          </div>
          <div className="flex flex-col bg-surface pt-2">
            <OutfitPicker pieces={wearWith} />
          </div>
        </section>
      )}

      <section id="reviews" className="mt-14 px-5 lg:mt-24 lg:px-10" aria-labelledby="reviews-title">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 id="reviews-title" className="display display-l">
              Reviews
            </h2>
            {p.rating ? (
              <div className="mt-4 flex items-center gap-3">
                <span className="display text-5xl">{p.rating.average.toFixed(1)}</span>
                <div>
                  <Stars rating={p.rating.average} size="md" />
                  <p className="mt-1 text-[0.9375rem] text-muted-foreground">
                    {p.rating.count} verified {p.rating.count === 1 ? "review" : "reviews"}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-ink-soft">No reviews yet. Reviews come only from customers who received this product.</p>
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
                  <time className="text-[0.9375rem] text-muted-foreground" dateTime={r.createdAt.toISOString()}>
                    {formatDate(r.createdAt)}
                  </time>
                </div>
                {r.title && <p className="mt-3 font-semibold">{r.title}</p>}
                <p className="mt-2 whitespace-pre-line text-ink-soft">{r.body}</p>
                <p className="mt-3 text-[0.9375rem] text-muted-foreground">
                  {r.author} · Verified purchase{r.sizeWorn ? ` · Size worn: ${r.sizeWorn}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {p.related.length > 0 && (
        <section className="mt-14 lg:mt-24" aria-labelledby="related-title">
          <h2 id="related-title" className="display display-l mb-5 px-5 lg:mb-8 lg:px-10">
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
      <summary className="flex items-center justify-between rounded-xl text-lg font-semibold">
        {title}
        <PlusIcon size={22} aria-hidden="true" className="transition-transform duration-300 group-open:rotate-45" />
      </summary>
      <div className="pt-3 text-ink-soft">{children}</div>
    </details>
  );
}
