import type { Metadata, Viewport } from "next";
import { Archivo, Hanken_Grotesk, Noto_Sans_Ethiopic } from "next/font/google";
import { brand } from "@/config/brand";
import "./globals.css";

// Self-hosted by next/font (no runtime requests to Google). See docs/DESIGN_SYSTEM.md §4.
// Display: Archivo with its width axis. Text and UI: Hanken Grotesk. Amharic: Noto Sans Ethiopic.
const heading = Archivo({ variable: "--font-heading", subsets: ["latin"], display: "swap", axes: ["wdth"] });
// Only a few words are in Amharic, so this one is not preloaded.
const ethiopic = Noto_Sans_Ethiopic({ variable: "--font-ethiopic", subsets: ["ethiopic"], display: "swap", preload: false });
const ui = Hanken_Grotesk({ variable: "--font-ui", subsets: ["latin"], display: "swap", weight: ["400", "500"] });

export const metadata: Metadata = {
  metadataBase: new URL(brand.siteUrl),
  title: { default: `${brand.name} — Contemporary fashion`, template: `%s | ${brand.name}` },
  description: brand.description,
  openGraph: { siteName: brand.name, type: "website", locale: "en_ET" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#fcfcfa",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${heading.variable} ${ui.variable} ${ethiopic.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
