import type { Metadata, Viewport } from "next";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { SmoothScroll } from "@/components/SmoothScroll";
import { ToTop } from "@/components/ToTop";
import { siteUrl } from "@/lib/seo";
import "./fonts.css";
import "./globals.css";
import "./pages.css";

/** The cuts every first screen needs. The rest load when a page uses them. */
const PRELOAD = ["saira-120-500", "saira-108-500", "hanken-400", "hanken-600"];

const description =
  "Aeronex India designs, builds and integrates unmanned aircraft for defence, security, logistics and field support, from Kopargaon, Maharashtra.";
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Aeronex India | Defence UAV systems", template: "%s | Aeronex India" },
  description,
  openGraph: { type: "website", siteName: "Aeronex India", locale: "en_IN", images: [{ url: "/media/og.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: "#050912", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {PRELOAD.map((f) => <link key={f} rel="preload" as="font" type="font/woff2" href={`/fonts/${f}-v1.woff2`} crossOrigin="anonymous" />)}
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <SmoothScroll />
        <Nav />
        {children}
        <Footer />
        <ToTop />
      </body>
    </html>
  );
}
