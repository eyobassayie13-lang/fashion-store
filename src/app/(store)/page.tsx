import Image from "next/image";
import Link from "next/link";
import { brand } from "@/config/brand";
import { isDemoMode } from "@/config/demo";
import { LOOKS, mixableGenders } from "@/config/mixer";
import { featuredProducts, getLooks, getMixer, getNavigation, type ProductCard } from "@/server/catalog";
import { wishlistIds } from "@/server/wishlist";
import { DepartmentTiles } from "@/components/store/department-tiles";
import { LookCard } from "@/components/store/look-card";
import { OutfitMixer } from "@/components/store/outfit-mixer";
import { ProductRail } from "@/components/store/product-card";
import { ButtonLink } from "@/components/ui/button";

const inCollection = (slug: string) => featuredProducts({ collections: { some: { collection: { slug } } } }, 10);

/** Homepage: build an outfit, then each campaign with its pieces, the departments and ready-made outfits. */
export default async function HomePage() {
  const demo = isDemoMode();
  const [mixer, offDuty, highland, nav, looks, wish] = await Promise.all([
    getMixer(),
    inCollection("off-duty"),
    inCollection("highland-edit"),
    getNavigation(),
    getLooks(LOOKS),
    wishlistIds(),
  ]);
  const canMix = mixableGenders(mixer).length > 0;

  return (
    <>
      {canMix && <OutfitMixer rows={mixer} />}

      <Campaign
        id="off-duty"
        level={canMix ? 2 : 1}
        title="Off Duty"
        text={`${demo ? "Concept pieces for the days in between: " : ""}${demo ? "heavy" : "Heavy"} hoodies, easy denim and tees.`}
        image={brand.campaign.offDutyImage}
        portrait={brand.campaign.offDutyPortrait}
        alt="Two models in white tees standing in front of a brick wall"
        focus="object-[60%_30%]"
        products={offDuty}
        wishlist={wish}
      />

      <div className="mt-10 lg:mt-16">
        <DepartmentTiles nav={nav} />
      </div>

      <div className="mt-10 lg:mt-16">
        <Campaign
          id="highland-edit"
          level={2}
          title="The Highland Edit"
          text="Soft tailoring, fine knits and washed linen, in the colours of the highlands at dusk."
          image={brand.campaign.heroImage}
          portrait={brand.campaign.heroPortrait}
          alt="Two models in ivory and sand linen sitting on warm rock at dusk"
          focus="object-[27%_60%]"
          products={highland}
          wishlist={wish}
        />
      </div>

      {looks.length > 0 && (
        <section className="pt-10 lg:pt-16" aria-labelledby="looks-title">
          <h2 id="looks-title" className="display display-l mb-5 px-4 lg:mb-8 lg:px-10">
            Ready-made outfits
          </h2>
          <ul className="rail flex gap-0.5 overflow-x-auto lg:grid lg:grid-cols-4 lg:overflow-visible">
            {looks.map((l) => (
              <li key={l.main.id} className="w-[78%] shrink-0 sm:w-[44%] lg:w-auto">
                <LookCard main={l.main} pieces={l.pieces} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/** One full-width photo, one name, one button, then the pieces themselves. */
function Campaign({
  id,
  level,
  title,
  text,
  image,
  portrait,
  alt,
  focus,
  products,
  wishlist,
}: {
  /** The collection's slug. */
  id: string;
  level: 1 | 2;
  title: string;
  text: string;
  image: string;
  /** The upright version for phones. */
  portrait: string;
  alt: string;
  /** Which part of the photo stays in view when it is cropped. */
  focus: string;
  products: ProductCard[];
  wishlist: Set<string>;
}) {
  const Heading = level === 1 ? "h1" : "h2";
  if (products.length === 0) return null;
  return (
    <section aria-labelledby={`${id}-title`}>
      <div className="relative h-[72svh] min-h-112 overflow-hidden bg-ink lg:h-[80svh]">
        {/* Lazy images that are not displayed are never downloaded, so each screen fetches one. */}
        <Image src={portrait} alt={alt} fill sizes="100vw" className="object-cover sm:hidden" />
        <Image src={image} alt={alt} fill sizes="(min-width:1024px) 100vw, 160vw" quality={85} className={`hidden object-cover sm:block ${focus}`} />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-t from-black/75 to-transparent" />
        <div className="absolute inset-x-4 bottom-6 text-white lg:inset-x-10 lg:bottom-10">
          <Heading id={`${id}-title`} className="display display-xl">
            {title}
          </Heading>
          <p className="mt-3 max-w-md text-lg">{text}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
            <ButtonLink href={`/collections/${id}`} size="lg" className="bg-white! text-[#111317]! hover:bg-mist!">
              Shop {title}
            </ButtonLink>
            <Link href="/new" className="link-quiet py-2 font-semibold">
              All new pieces
            </Link>
          </div>
        </div>
      </div>
      <div className="pt-0.5">
        <ProductRail products={products} wishlist={wishlist} back="/" />
      </div>
    </section>
  );
}
