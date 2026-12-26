import Image from "next/image";
import Link from "next/link";
import { brand } from "@/config/brand";
import { isDemoMode } from "@/config/demo";
import { prisma } from "@/lib/db";
import { ACCESSORY_CATEGORIES, featuredProducts } from "@/server/catalog";
import { onSale } from "@/server/visibility";
import { wishlistIds } from "@/server/wishlist";
import { ProductRail } from "@/components/store/product-card";
import { ButtonLink } from "@/components/ui/button";
import { ArrowIcon } from "@/components/ui/icons";

const NEW_SEASON = "highland-edit";

/**
 * Homepage (DESIGN_SYSTEM §7). Plain cotton with one woven edge: a quiet hero, the band as its hem,
 * then products straight away. Sections with no data are omitted. Service promises open the footer.
 */
export default async function HomePage() {
  const demo = isDemoMode();
  const [newArrivals, accessoryCats, wish] = await Promise.all([
    featuredProducts({ isNewArrival: true }, 8),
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

      {newArrivals.length > 0 && (
        <section className="mx-auto mt-14 max-w-[100rem] px-5 lg:mt-20 lg:px-10" aria-labelledby="new-title">
          <div className="mb-6 flex items-baseline justify-between gap-6 lg:mb-9">
            <h2 id="new-title" className="display display-m">
              New arrivals
            </h2>
            <Link href="/new" className="link-quiet shrink-0 text-[0.875rem]">
              View all
            </Link>
          </div>
          <ProductRail products={newArrivals} wishlist={wish} back="/" />
        </section>
      )}

      {/* Women and men: one wide, one narrow, sharing a baseline */}
      <section className="mx-auto mt-20 max-w-[100rem] px-5 lg:mt-32 lg:px-10" aria-label="Women and men">
        <ul className="grid gap-x-3 gap-y-10 md:grid-cols-12 lg:gap-x-6">
          {[
            { label: "Women", sub: "Coats, soft tailoring and evening", href: "/women", image: brand.campaign.womenImage, alt: "Two women in sand trench coats in afternoon light", span: "md:col-span-7", focus: "object-[50%_22%]", sizes: "(min-width:768px) 58vw, 100vw" },
            { label: "Men", sub: "Suits, overcoats and fine knits", href: "/men", image: brand.campaign.menImage, alt: "Man in sunglasses and a belted pale-grey wool coat on a city street", span: "md:col-span-5", focus: "object-[50%_20%]", sizes: "(min-width:768px) 42vw, 100vw" },
          ].map((d) => (
            <li key={d.href} className={d.span}>
              <Link href={d.href} className="group block">
                <div className="relative aspect-[4/5] overflow-hidden bg-stone md:aspect-auto md:h-[clamp(26rem,52vw,46rem)]">
                  <Image src={d.image} alt={d.alt} fill sizes={d.sizes} quality={85} className={`zoom-media editorial-zoom object-cover ${d.focus}`} />
                </div>
                <h2 className="display display-l mt-5 group-hover:text-accent">{d.label}</h2>
                <p className="mt-2 text-[0.9375rem] text-muted">{d.sub}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Tailoring: the one full-width block of juniper */}
      <section className="on-juniper mt-20 lg:mt-32" aria-labelledby="campaign-title">
        <div className="grid lg:grid-cols-12">
          <div className="relative aspect-[5/4] overflow-hidden lg:col-span-7 lg:aspect-auto lg:min-h-[44rem]">
            <Image
              src={brand.campaign.editorialImage}
              alt="Woman in a sand-coloured oversized top, sitting in sunlight"
              fill
              sizes="(min-width:1024px) 58vw, 100vw"
              quality={85}
              className="object-cover object-[68%_center]"
            />
          </div>
          <div className="flex flex-col justify-between gap-12 px-5 py-14 lg:col-span-5 lg:px-14 lg:py-16">
            <div className="relative hidden aspect-[3/2] w-1/2 overflow-hidden lg:block">
              <Image src={brand.campaign.clothImage} alt="Close view of navy wool twill" fill sizes="20vw" className="object-cover" />
            </div>
            <div>
              <h2 id="campaign-title" className="display display-l">
                Considered tailoring
              </h2>
              <p className="mt-5 max-w-md text-[1rem] leading-relaxed text-ink-soft">
                Soft shoulders, fluid cloth and proportions that move with you, from the first meeting of the day to dinner.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
                <ButtonLink href="/collections/considered-tailoring" size="lg">
                  Shop tailoring
                </ButtonLink>
                <Link href="/pages/about" className="link-quiet py-3 text-[0.875rem]">
                  Read our story
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Accessories: a category index beside one portrait */}
      {accessoryCats.length > 0 && (
        <section className="mx-auto mt-20 max-w-[100rem] px-5 lg:mt-32 lg:px-10" aria-labelledby="acc-title">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-6">
            <div className="lg:col-span-6">
              <h2 id="acc-title" className="display display-l">
                Accessories
              </h2>
              <p className="mt-4 max-w-md leading-relaxed text-ink-soft">
                Structured leather, burnished loafers and a quiet watch: the details that make an outfit feel complete.
              </p>
              <ul className="mt-9 border-t border-line">
                {accessoryCats.map((c) => {
                  const img = c.products[0]?.images[0];
                  return (
                    <li key={c.slug} className="border-b border-line">
                      <Link href={`/accessories/${c.slug}`} className="group flex items-center gap-5 py-4">
                        <span className="relative block aspect-[3/4] w-16 shrink-0 overflow-hidden bg-stone">
                          {img && <Image src={img.url} alt="" fill sizes="64px" className="object-cover" />}
                        </span>
                        <span className="flex-1">
                          <span className="display display-s block group-hover:text-accent">{c.name}</span>
                          <span className="mt-1 block text-[0.8125rem] text-muted">
                            {c._count.products} {c._count.products === 1 ? "piece" : "pieces"}
                          </span>
                        </span>
                        <ArrowIcon width={18} height={18} className="transition-transform duration-300 group-hover:translate-x-1" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
            <Link href="/accessories" className="group relative order-first block aspect-[4/5] overflow-hidden bg-stone lg:order-none lg:col-span-5 lg:col-start-8">
              <Image
                src={brand.campaign.accessoriesImage}
                alt="Cognac leather penny loafers on a dark stool"
                fill
                sizes="(min-width:1024px) 42vw, 100vw"
                quality={85}
                className="zoom-media editorial-zoom object-cover"
              />
            </Link>
          </div>
        </section>
      )}
    </>
  );
}

/**
 * Type on plain cotton, the photograph beside it (above it on phones), and the woven band as the hem.
 * On desktop the three fill the first screen, and grow if the text needs more room.
 */
function Hero({ demo }: { demo: boolean }) {
  return (
    <section aria-labelledby="hero-title">
      <div className="flex flex-col-reverse lg:grid lg:min-h-[min(calc(100svh-7rem-110px),56rem)] lg:grid-cols-12">
        <div className="flex flex-col justify-between gap-10 px-5 pb-10 pt-7 lg:col-span-5 lg:pb-12 lg:pl-[max(2.5rem,calc((100vw-100rem)/2+2.5rem))] lg:pr-10 lg:pt-10">
          <p lang="am" className="hidden text-[1.5rem] font-semibold leading-tight text-accent lg:block">
            አዲስ አበባ
          </p>
          <div>
            <h1 id="hero-title" className="rise-in display display-xl">
              The Highland Edit
            </h1>
            <p className="rise-in mt-5 max-w-md text-[1rem] leading-relaxed text-ink-soft [animation-delay:80ms] lg:mt-7 lg:text-[1.0625rem]">
              {demo ? "A concept collection of soft" : "Soft"} tailoring, fine knits and washed linen, in the colours of the highlands at dusk.
            </p>
            <ButtonLink href={`/collections/${NEW_SEASON}`} size="lg" className="rise-in mt-7 w-full [animation-delay:160ms] sm:w-auto lg:mt-9">
              Shop the collection
            </ButtonLink>
          </div>
        </div>
        <div className="relative aspect-[6/5] overflow-hidden bg-stone sm:aspect-[16/10] lg:col-span-7 lg:aspect-auto">
          <Image
            src={brand.campaign.heroImage}
            alt="Two models in ivory and sand linen sitting on warm rock at dusk"
            fill
            loading="eager"
            fetchPriority="high"
            sizes="(min-width:1024px) 75vw, 125vw"
            quality={85}
            className="object-cover object-[27%_60%]"
          />
        </div>
      </div>
      <div className="tibeb" aria-hidden="true" />
    </section>
  );
}
