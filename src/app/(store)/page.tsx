import { onSale } from "@/server/visibility";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { brand } from "@/config/brand";
import { featuredProducts } from "@/server/catalog";
import { getSettings } from "@/server/settings";
import { wishlistIds } from "@/server/wishlist";
import { ProductRail, ProductGrid, ProductCard } from "@/components/store/product-card";
import { ButtonLink } from "@/components/ui/button";
import { ArrowIcon, CashIcon, ExchangeIcon, RulerIcon, TruckIcon } from "@/components/ui/icons";

export default async function HomePage() {
  const [newArrivals, statement, featured, collections, wish, settings, lookSource] = await Promise.all([
    featuredProducts({ isNewArrival: true }, 8),
    featuredProducts({ isStatement: true }, 3),
    featuredProducts({ isFeatured: true }, 8, "popular"),
    prisma.collection.findMany({
      where: { isActive: true, isFeatured: true, products: { some: { product: { ...onSale() } } } },
      select: { name: true, slug: true, description: true, imageUrl: true },
      orderBy: { sortOrder: "asc" },
      take: 3,
    }),
    wishlistIds(),
    getSettings(),
    // "Complete the look": the newest featured product that has an outfit configured by the team.
    prisma.product.findFirst({
      where: { ...onSale(), isFeatured: true, relations: { some: { kind: "OUTFIT", related: { ...onSale() } } } },
      select: { id: true, name: true, slug: true },
      orderBy: { publishedAt: "desc" },
    }),
  ]);

  const look = lookSource
    ? await featuredProducts(
        {
          OR: [
            { id: lookSource.id },
            { relatedTo: { some: { productId: lookSource.id, kind: "OUTFIT" } } },
          ],
        },
        4,
      )
    : [];

  return (
    <>
      {/* Hero */}
      <section className="relative">
        <div className="relative h-[78svh] min-h-[30rem] w-full overflow-hidden bg-stone lg:h-[86vh]">
          <Image src={brand.campaign.heroImage} alt="" fill priority unoptimized className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-ink/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 mx-auto max-w-screen-2xl px-4 pb-12 text-paper lg:px-8 lg:pb-20">
            <p className="eyebrow mb-4 text-paper/85">The new season</p>
            <h1 className="display max-w-3xl text-[2.6rem] sm:text-6xl lg:text-7xl">{brand.promise}</h1>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/women" variant="secondary" size="lg">
                Shop women
              </ButtonLink>
              <ButtonLink href="/men" variant="secondary" size="lg">
                Shop men
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      {/* Women / Men split */}
      <section className="mx-auto grid max-w-screen-2xl grid-cols-2 gap-2 px-4 pt-2 lg:gap-4 lg:px-8 lg:pt-4" aria-label="Shop by department">
        {[
          { label: "Women", href: "/women", image: brand.campaign.womenImage },
          { label: "Men", href: "/men", image: brand.campaign.menImage },
        ].map((d) => (
          <Link key={d.href} href={d.href} className="group relative block aspect-[4/5] overflow-hidden bg-stone sm:aspect-[5/4]">
            <Image src={d.image} alt="" fill unoptimized className="object-cover transition-transform duration-700 group-hover:scale-[1.02]" />
            <div className="absolute inset-0 bg-ink/10" />
            <span className="absolute bottom-4 left-4 bg-paper px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] lg:bottom-8 lg:left-8">
              {d.label}
            </span>
          </Link>
        ))}
      </section>

      {newArrivals.length > 0 && (
        <Section title="New arrivals" eyebrow="Just in" href="/new" linkLabel="Shop new in">
          <ProductRail products={newArrivals} wishlist={wish} back="/" />
        </Section>
      )}

      {collections.length > 0 && (
        <Section title="Featured collections" eyebrow="Curated" href="/collections" linkLabel="All collections">
          <ul className="grid gap-4 md:grid-cols-3">
            {collections.map((c) => (
              <li key={c.slug}>
                <Link href={`/collections/${c.slug}`} className="group block">
                  <div className="relative aspect-[4/5] overflow-hidden bg-stone">
                    {c.imageUrl && <Image src={c.imageUrl} alt="" fill unoptimized className="object-cover transition-transform duration-700 group-hover:scale-[1.02]" />}
                  </div>
                  <h3 className="display mt-4 text-2xl">{c.name}</h3>
                  {c.description && <p className="mt-1 line-clamp-2 text-sm text-muted">{c.description}</p>}
                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
                    Explore <ArrowIcon width={14} height={14} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {statement.length > 0 && (
        <section className="mx-auto mt-24 max-w-screen-2xl px-4 lg:px-8">
          <div className="grid items-start gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4 lg:sticky lg:top-32">
              <p className="eyebrow text-accent">Statement pieces</p>
              <h2 className="display mt-3 text-4xl lg:text-5xl">One piece. The whole outfit changes.</h2>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
                A small edit of standout pieces, chosen to sit on top of the essentials you already wear.
              </p>
            </div>
            <ul className="grid grid-cols-2 gap-3 lg:col-span-8 lg:grid-cols-3 lg:gap-5">
              {statement.map((p) => (
                <li key={p.id}>
                  <ProductCard product={p} wishlisted={wish.has(p.id)} back="/" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {lookSource && look.length > 1 && (
        <Section title="Complete the look" eyebrow="Styled by our team" href={`/products/${lookSource.slug}`} linkLabel="See the full look">
          <ProductRail products={look} wishlist={wish} back="/" />
        </Section>
      )}

      {featured.length > 0 && (
        <Section title="Most wanted" eyebrow="Featured" href="/shop?sort=popular" linkLabel="Shop all">
          <ProductGrid products={featured} wishlist={wish} back="/" priorityCount={0} />
        </Section>
      )}

      {/* Brand introduction */}
      <section className="mx-auto mt-28 max-w-screen-2xl px-4 lg:px-8">
        <div className="grid items-center gap-10 bg-stone lg:grid-cols-2">
          <div className="relative aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[32rem]">
            <Image src={brand.campaign.storyImage} alt="" fill unoptimized className="object-cover" />
          </div>
          <div className="px-6 pb-12 lg:px-16 lg:py-16">
            <p className="eyebrow text-accent">About us</p>
            <h2 className="display mt-3 text-4xl lg:text-5xl">Fewer, better choices.</h2>
            <p className="mt-5 max-w-lg leading-relaxed text-ink-soft">{brand.description}</p>
            <p className="mt-3 max-w-lg leading-relaxed text-ink-soft">
              We combine our own label with pieces from carefully selected Ethiopian and international makers. Everything is checked,
              photographed and measured by our team before it reaches the shop.
            </p>
            <ButtonLink href="/pages/about" variant="outline" className="mt-8">
              Our story
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* Service promises: driven by the store's real settings */}
      <section className="mx-auto mt-20 max-w-screen-2xl px-4 lg:px-8" aria-label="Our service">
        <ul className="grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          <Service icon={<TruckIcon />} title="Delivery in Addis Ababa" text="Delivery fee and timing are shown for your area before you pay." href="/pages/shipping" />
          {settings.cashOnDeliveryEnabled && (
            <Service icon={<CashIcon />} title="Pay on delivery" text="Pay in cash or by mobile money when your order arrives." href="/pages/shipping" />
          )}
          {settings.exchangesEnabled && (
            <Service icon={<ExchangeIcon />} title={`${settings.returnWindowDays}-day exchanges`} text="Wrong size? Request an exchange from your account." href="/pages/returns" />
          )}
          <Service icon={<RulerIcon />} title="Real measurements" text="Garment measurements in centimetres on every product we have measured." href="/shop" />
        </ul>
      </section>
    </>
  );
}

function Section({
  title,
  eyebrow,
  href,
  linkLabel,
  children,
}: {
  title: string;
  eyebrow?: string;
  href?: string;
  linkLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mx-auto mt-20 max-w-screen-2xl px-4 lg:mt-24 lg:px-8">
      <div className="mb-7 flex items-end justify-between gap-4">
        <div>
          {eyebrow && <p className="eyebrow mb-2 text-muted">{eyebrow}</p>}
          <h2 className="display text-3xl lg:text-4xl">{title}</h2>
        </div>
        {href && (
          <Link href={href} className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider hover:text-accent">
            {linkLabel} <ArrowIcon width={14} height={14} />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function Service({ icon, title, text, href }: { icon: React.ReactNode; title: string; text: string; href: string }) {
  return (
    <li className="bg-paper">
      <Link href={href} className="flex h-full gap-4 p-6 hover:bg-surface">
        <span className="text-ink-soft">{icon}</span>
        <span>
          <span className="block text-sm font-semibold">{title}</span>
          <span className="mt-1 block text-sm text-muted">{text}</span>
        </span>
      </Link>
    </li>
  );
}
