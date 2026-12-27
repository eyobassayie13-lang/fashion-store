/**
 * Central brand identity. Replace these values when the business owner
 * supplies the final name, logo, imagery and contact details.
 * Colours and fonts live in src/app/globals.css (CSS variables under :root).
 */
export const brand = {
  // Placeholder until the business chooses a name. Set NEXT_PUBLIC_BRAND_NAME to override.
  name: process.env.NEXT_PUBLIC_BRAND_NAME || "Brand Name",
  shortName: process.env.NEXT_PUBLIC_BRAND_SHORT_NAME || "Brand",
  promise: "Contemporary fashion. Thoughtfully selected. Made accessible.",
  description:
    "Contemporary menswear and womenswear, thoughtfully selected from our own label and trusted partners, delivered across Addis Ababa.",
  // Path to a logo image in /public. When null, the wordmark (brand name in the display font) is used.
  logoUrl: null as string | null,
  // Campaign imagery: free Unsplash and Burst photographs, sources in public/demo/asset-manifest.json.
  // Replace with the brand's own photography when available.
  campaign: {
    heroImage: "/demo/campaign/hero.webp",
    heroPortrait: "/demo/campaign/hero-portrait.webp",
    offDutyImage: "/demo/campaign/off-duty.webp",
    offDutyPortrait: "/demo/campaign/off-duty-portrait.webp",
    menImage: "/demo/products/danakil-double-breasted-coat-1.webp",
    womenImage: "/demo/campaign/women.webp",
    accessoriesImage: "/demo/campaign/accessories.webp",
    editorialImage: "/demo/campaign/editorial.webp",
    storyImage: "/demo/campaign/philosophy.webp",
    clothImage: "/demo/campaign/cloth.webp",
  },
  contact: {
    phone: process.env.NEXT_PUBLIC_CONTACT_PHONE || "",
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "",
    address: process.env.NEXT_PUBLIC_CONTACT_ADDRESS || "Addis Ababa, Ethiopia",
  },
  // Leave a URL empty to hide that link.
  social: {
    instagram: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM || "",
    tiktok: process.env.NEXT_PUBLIC_SOCIAL_TIKTOK || "",
    telegram: process.env.NEXT_PUBLIC_SOCIAL_TELEGRAM || "",
    facebook: process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK || "",
  },
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  orderPrefix: process.env.ORDER_NUMBER_PREFIX || "ORD",
} as const;

export const locale = {
  currency: "ETB",
  timeZone: "Africa/Addis_Ababa",
  defaultCity: "Addis Ababa",
} as const;
