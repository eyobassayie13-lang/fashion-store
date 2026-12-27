import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { brand } from "@/config/brand";
import { isDemoMode } from "@/config/demo";

export default async function robots(): Promise<MetadataRoute.Robots> {
  // Read at request time: DEMO_MODE is a runtime setting.
  await connection();
  const base = brand.siteUrl.replace(/\/$/, "");
  // A demonstration store (fictional products) is not indexed at all.
  if (isDemoMode()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private or per-customer pages: nothing useful to index.
      disallow: ["/admin", "/account", "/cart", "/checkout", "/orders", "/payments", "/wishlist", "/login", "/register", "/api", "/search"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
