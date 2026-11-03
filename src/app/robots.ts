import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";

export default function robots(): MetadataRoute.Robots {
  const base = brand.siteUrl.replace(/\/$/, "");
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
