import type { Metadata, Viewport } from "next";
import { Archivo, Inter, JetBrains_Mono } from "next/font/google";
import { brand, drop } from "@/lib/brand";
import { CartProvider } from "@/lib/cart";
import { Header } from "@/components/chrome/Header";
import { Footer } from "@/components/chrome/Footer";
import { CartDrawer } from "@/components/shop/CartDrawer";
import { WhatsAppFloat } from "@/components/chrome/WhatsAppFloat";
import { Analytics } from "@/components/chrome/Analytics";
import "./globals.css";

/**
 * Archivo for display: a grotesk with genuinely tight, sharp terminals that
 * holds up at the enormous sizes the drop headings use. "Ancient yet modern"
 * per the brand board — the runic feel comes from the tracking and the custom
 * wordmark, not from a novelty typeface that would date in a season.
 */
const archivo = Archivo({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-archivo",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

/** Every number on the site — prices, unit counts, order tokens. */
const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono-jet",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(brand.url),
  title: {
    default: `${brand.name} — ${brand.tagline}`,
    template: `%s — ${brand.name}`,
  },
  description: brand.essence,
  keywords: [
    "AAVAR",
    "Indian streetwear",
    "dark mythology clothing",
    "oversized tees India",
    "DROP 001 ORIGIN",
    "limited drop",
  ],
  openGraph: {
    type: "website",
    siteName: brand.name,
    title: `${brand.name} — ${drop.code} / ${drop.name}`,
    description: `${drop.designs} designs. ${drop.unitsPerDesign} of each. ${brand.essence}`,
    locale: "en_IN",
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: "#08080a",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${archivo.variable} ${inter.variable} ${mono.variable}`}>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="label sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-bone focus:px-4 focus:py-3 focus:text-void"
        >
          Skip to content
        </a>

        <CartProvider>
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <CartDrawer />
          <WhatsAppFloat />
        </CartProvider>

        <Analytics />
      </body>
    </html>
  );
}
