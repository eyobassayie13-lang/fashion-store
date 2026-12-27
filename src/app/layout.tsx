import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk } from "next/font/google";
import { brand } from "@/config/brand";
import "./globals.css";

// Self-hosted by next/font (no runtime requests to Google). One family for everything; see docs/DESIGN_SYSTEM.md.
const ui = Familjen_Grotesk({ variable: "--font-ui", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(brand.siteUrl),
  title: { default: `${brand.name} — Contemporary fashion`, template: `%s | ${brand.name}` },
  description: brand.description,
  openGraph: { siteName: brand.name, type: "website", locale: "en_ET" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#cfe3ff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${ui.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
