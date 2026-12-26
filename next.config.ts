import type { NextConfig } from "next";

/*
 * Cache Components is deliberately left off for this MVP: every storefront page reads
 * live stock and session data, so request-time rendering is the correct default and keeps
 * the data flow simple. It can be adopted later for static editorial pages.
 */
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    serverActions: {
      // Product images are uploaded through server actions.
      bodySizeLimit: "12mb",
    },
  },
  poweredByHeader: false,
  images: {
    // Responsive images for the storefront (DESIGN_SYSTEM §5). Only our own folders may be optimised.
    localPatterns: [
      { pathname: "/demo/**", search: "" },
      { pathname: "/media/**", search: "" },
    ],
    qualities: [75, 85],
    formats: ["image/webp"],
    minimumCacheTTL: 2678400, // 31 days: demo assets change only with a new file name
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
