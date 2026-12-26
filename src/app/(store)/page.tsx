import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { brand } from "@/config/brand";
import { isDemoMode } from "@/config/demo";
import { prisma } from "@/lib/db";
import { ACCESSORY_CATEGORIES, featuredProducts, type ProductCard as Card } from "@/server/catalog";
import { onSale } from "@/server/visibility";
import { wishlistIds } from "@/server/wishlist";
import { ProductCard } from "@/components/store/product-card";
import { ArrowIcon } from "@/components/ui/icons";

const NEW_SEASON = "highland-edit";

/**
 * Homepage (DESIGN_SYSTEM §2, §6). Each section has its own composition so the page reads as an
 * editorial sequence, not a stack of identical product grids. Sections with no data are omitted.
 */
export default async function HomePage() {
  const demo = isDemoMode();
  const [newArrivals, featured, accessoryCats, wish] = await Promise.all([
    featuredProducts({ isNewArrival: true }, 8),
    featuredProducts({ isFeatured: true }, 5, "popular"),
    prisma.category.findMany({
      where: { slug: { in: ACCESSORY_CATEGORIES }, products: { some: onSale() } },
      select: {
        name: true,
        slug: true,
        _count: { select: { products: { where: onSale() } } },
        products: {
          where: onSale(),
          take: 1,
          orderBy: { publishedAt: "desc" },
          select: { images: { take: 1, orderBy: { position: "asc" }, select: { url: true, alt: true } } },
        },
      },
      orderBy: { sortOrder: "asc" },
    }),
    wishlistIds(),
  ]);

  return (
    <>
      <Hero demo={demo} />

      {/* Introduction: an asymmetric statement */}
      <section className="mx-auto mt-24 max-w-[100rem] px-5 lg:mt-36 lg:px-10" data-reveal>
        <div className="grid gap-8 lg:grid-cols-12">
          <p className="text-[0.8125rem] leading-relaxed text-muted lg:col-span-3">
            Addis Ababa <span lang="am">· አዲስ አበባ</span>
            <br />
            Season one
          </p>
          <div className="lg:col-span-8 lg:col-start-5">
            <h2 className="display display-l">
              Contemporary fashion. <span className="display-italic">Thoughtfully selected.</span> Made accessible.
            </h2>
            <p className="mt-8 max-w-xl text-[1rem] leading-relaxed text-ink-soft">
              A considered wardrobe of tailoring, knitwear and leather goods, chosen for the cloth, the cut and the way each piece wears long
              after the first day.
            </p>
          </div>
        </div>
      </section>

      {/* Women and men: a large pair */}
      <section className="mx-auto mt-24 max-w-[100rem] px-5 lg:mt-36 lg:px-10" aria-label="Women and men" data-reveal>
        <ul className="grid gap-x-3 gap-y-12 md:grid-cols-2 lg:gap-x-6">
          {[
            { label: "Women", sub: "Coats, soft tailoring and evening", href: "/women", image: brand.campaign.womenImage, alt: "Two women in sand trench coats in afternoon light" },
            { label: "Men", sub: "Suits, overcoats and fine knits", href: "/men", image: brand.campaign.menImage, alt: "Man in a camel overcoat over a brown roll-neck" },
          ].map((d) => (
            <li key={d.href}>
              <Link href={d.href} className="group block">
                <div className="relative aspect-[4/5] overflow-hidden bg-stone">
                  <Image src={d.image} alt={d.alt} fill sizes="(min-width:768px) 50vw, 100vw" quality={85} className="zoom-media editorial-zoom object-cover" />
                </div>
                <div className="mt-5 flex items-baseline justify-between gap-6">
                  <div>
                    <h2 className="display display-m">{d.label}</h2>
                    <p className="mt-1.5 text-[0.875rem] text-muted">{d.sub}</p>
                  </div>
                  <span className="link-quiet shrink-0 text-[0.875rem]">Shop {d.label.toLowerCase()}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* New arrivals: a horizontal scroller that bleeds off the right edge */}
      {newArrivals.length > 0 && (
        <section className="mt-24 lg:mt-36" aria-labelledby="new-title" data-reveal>
          <div className="mx-auto flex max-w-[100rem] items-end justify-between gap-6 px-5 lg:px-10">
            <h2 id="new-title" className="display display-m">
              New arrivals
            </h2>
            <Link href="/new" className="link-quiet shrink-0 text-[0.875rem]">
              View all
            </Link>
          </div>
          <Scroller products={newArrivals} wishlist={wish} label="New arrivals" />
        </section>
      )}

      {/* Editorial campaign: large image, offset detail and text */}
      <section className="mx-auto mt-24 max-w-[100rem] px-5 lg:mt-36 lg:px-10" aria-labelledby="campaign-title" data-reveal>
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-6">
          <Link href="/collections/considered-tailoring" className="group relative block aspect-[4/5] overflow-hidden bg-stone sm:aspect-[16/10] lg:col-span-7">
            <Image
              src={brand.campaign.editorialImage}
              alt="Woman in a sand-coloured oversized top, sitting in sunlight"
              fill
              sizes="(min-width:1024px) 58vw, 100vw"
              quality={85}
              className="zoom-media editorial-zoom object-cover object-[68%_center]"
            />
          </Link>
          <div className="flex flex-col lg:col-span-4 lg:col-start-9 lg:justify-end">
            <div className="relative mb-12 hidden aspect-[4/5] w-3/5 overflow-hidden bg-stone lg:block">
              <Image src={brand.campaign.clothImage} alt="Close view of navy wool twill" fill sizes="16vw" className="object-cover" />
            </div>
            <p className="text-[0.8125rem] text-muted">Campaign</p>
            <h2 id="campaign-title" className="display display-l mt-3">
              Considered <span className="display-italic">tailoring</span>
            </h2>
            <p className="mt-5 max-w-sm leading-relaxed text-ink-soft">
              Soft shoulders, fluid cloth and proportions that move with you, from the first meeting of the day to dinner.
            </p>
            <Link href="/collections/considered-tailoring" className="link-quiet mt-7 self-start text-[0.875rem]">
              Explore tailoring
            </Link>
          </div>
        </div>
      </section>

      {/* Selected pieces: one large feature, four smaller */}
      {featured.length > 0 && (
        <section className="mx-auto mt-24 max-w-[100rem] px-5 lg:mt-36 lg:px-10" aria-labelledby="featured-title" data-reveal>
          <div className="mb-10 flex items-end justify-between gap-6">
            <h2 id="featured-title" className="display display-m">
              Selected pieces
            </h2>
            <Link href="/shop?sort=popular" className="link-quiet shrink-0 text-[0.875rem]">
              Shop all
            </Link>
          </div>
          <div className="grid gap-x-3 gap-y-10 lg:grid-cols-12 lg:gap-x-6">
            <div className="lg:col-span-6">
              <ProductCard product={featured[0]} wishlisted={wish.has(featured[0].id)} back="/" />
            </div>
            {featured.length > 1 && (
              <ul className="grid grid-cols-2 gap-x-3 gap-y-10 lg:col-span-6 lg:gap-x-6">
                {featured.slice(1, 5).map((p) => (
                  <li key={p.id}>
                    <ProductCard product={p} wishlisted={wish.has(p.id)} back="/" />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* Accessories: portrait image and an editorial category index */}
      {accessoryCats.length > 0 && (
        <section className="mx-auto mt-24 max-w-[100rem] px-5 lg:mt-36 lg:px-10" aria-labelledby="acc-title" data-reveal>
          <div className="grid items-end gap-10 lg:grid-cols-12 lg:gap-6">
            <Link href="/accessories" className="group relative block aspect-[4/5] overflow-hidden bg-stone lg:col-span-5">
              <Image
                src={brand.campaign.accessoriesImage}
                alt="Cognac leather penny loafers on a dark stool"
                fill
                sizes="(min-width:1024px) 42vw, 100vw"
                quality={85}
                className="zoom-media editorial-zoom object-cover"
              />
            </Link>
            <div className="lg:col-span-6 lg:col-start-7 lg:pb-4">
              <p className="text-[0.8125rem] text-muted">Accessories</p>
              <h2 id="acc-title" className="display display-l mt-3">
                The finishing <span className="display-italic">pieces</span>
              </h2>
              <p className="mt-5 max-w-md leading-relaxed text-ink-soft">
                Structured leather, burnished loafers and a quiet watch: the details that make an outfit feel complete.
              </p>
              <ul className="mt-10 border-t border-line">
                {accessoryCats.map((c) => {
                  const img = c.products[0]?.images[0];
                  return (
                    <li key={c.slug} className="border-b border-line">
                      <Link href={`/accessories/${c.slug}`} className="group flex items-center gap-5 py-4">
                        <span className="relative block aspect-[3/4] w-12 shrink-0 overflow-hidden bg-stone">
                          {img && <Image src={img.url} alt="" fill sizes="48px" className="object-cover" />}
                        </span>
                        <span className="display display-s flex-1 group-hover:text-accent">{c.name}</span>
                        <span className="text-[0.8125rem] tabular-nums text-muted">{c._count.products}</span>
                        <ArrowIcon width={16} height={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Brand philosophy */}
      <section className="mx-auto mt-28 max-w-[100rem] px-5 lg:mt-40 lg:px-10" aria-labelledby="philosophy-title" data-reveal>
        <div className="mx-auto max-w-4xl text-center">
          <div className="tibeb mx-auto w-40" aria-hidden="true" />
          <h2 id="philosophy-title" className="display display-l mt-10">
            We would rather offer fewer pieces, and stand behind <span className="display-italic">every one.</span>
          </h2>
        </div>
        <ul className="mx-auto mt-16 grid max-w-5xl gap-10 border-t border-line pt-10 sm:grid-cols-3">
          {[
            ["Cloth", "Wool, linen, cashmere blends and leather, chosen for how they feel and how they age."],
            ["Cut", "Proportions that flatter without trying: soft shoulders, honest lengths, room to move."],
            ["Care", "Every piece is described with its material, care and garment measurements, before you buy."],
          ].map(([t, d]) => (
            <li key={t}>
              <p className="display display-s">{t}</p>
              <p className="mt-2 text-[0.875rem] leading-relaxed text-muted">{d}</p>
            </li>
          ))}
        </ul>
        <p className="mt-12 text-center">
          <Link href="/pages/about" className="link-quiet text-[0.875rem]">
            Read our story
          </Link>
        </p>
      </section>
    </>
  );
}

/** Full-bleed campaign hero. Art-directed: landscape crop on desktop, portrait crop on phones; type sits in the sky. */
function Hero({ demo }: { demo: boolean }) {
  const common = { alt: "Two models in ivory and sand linen sitting on warm rock at dusk", sizes: "100vw", quality: 85 };
  const {
    props: { srcSet: wide },
  } = getImageProps({ ...common, src: brand.campaign.heroImage, width: 2400, height: 1350 });
  const {
    props: { srcSet: tall, ...img },
  } = getImageProps({ ...common, src: brand.campaign.heroPortraitImage, width: 1080, height: 1440 });

  return (
    <section className="relative" aria-labelledby="hero-title">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-stone sm:aspect-[16/10] lg:aspect-auto lg:h-[calc(100svh-7.5rem)] lg:min-h-[38rem]">
        <picture>
          <source media="(min-width: 640px)" srcSet={wide} />
          <source srcSet={tall} />
          <img {...img} alt={common.alt} loading="eager" fetchPriority="high" className="absolute inset-0 size-full object-cover object-[50%_40%] lg:object-[50%_55%]" />
        </picture>
      </div>
      {/* Phones and tablets: the title sits beneath the photograph. Desktop: in the open sky, upper right. */}
      <div className="mx-auto max-w-[100rem] px-5 pt-9 lg:absolute lg:inset-x-0 lg:top-0 lg:px-10 lg:pt-[10vh]">
        <div className="lg:ml-auto lg:w-[27rem] xl:w-[30rem]">
          <p className="rise-in text-[0.8125rem] text-ink-soft">{demo ? "Concept collection · " : ""}New season</p>
          <h1 id="hero-title" className="rise-in display display-xl mt-4 [animation-delay:80ms] lg:text-[4.75rem] xl:text-[5.25rem]">
            The Highland <span className="display-italic">Edit</span>
          </h1>
          <p className="rise-in mt-5 max-w-sm text-[0.95rem] leading-relaxed text-ink-soft [animation-delay:160ms] lg:hidden">
            Soft tailoring, fine knits and washed linen in the colours of the highlands at dusk.
          </p>
          <Link href={`/collections/${NEW_SEASON}`} className="rise-in link-quiet mt-6 inline-block text-[0.9rem] text-ink [animation-delay:240ms]">
            Discover the collection
          </Link>
        </div>
      </div>
    </section>
  );
}

/** A keyboard-scrollable horizontal row of products, aligned to the page margin and bleeding off the right edge. */
function Scroller({ products, wishlist, label }: { products: Card[]; wishlist: Set<string>; label: string }) {
  return (
    <ul
      className="rail mt-10 flex gap-3 overflow-x-auto pb-2 pl-5 pr-5 [scroll-padding-left:1.25rem] lg:gap-6 lg:pl-[max(2.5rem,calc((100vw-100rem)/2+2.5rem))] lg:[scroll-padding-left:max(2.5rem,calc((100vw-100rem)/2+2.5rem))]"
      aria-label={label}
      tabIndex={0}
    >
      {products.map((p, i) => (
        <li key={p.id} className="w-[68%] shrink-0 sm:w-[40%] lg:w-[22.5%]">
          <ProductCard product={p} wishlisted={wishlist.has(p.id)} back="/" priority={i < 2} />
        </li>
      ))}
    </ul>
  );
}
