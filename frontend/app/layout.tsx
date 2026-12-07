import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ShopProvider } from "@/components/ShopProvider";
import Header from "@/components/store/Header";
import Footer from "@/components/store/Footer";
import "./globals.css";
import "./design.css";

const siteOrigin =
  process.env.APP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: { default: "HOROLOGY | Timeless by Design", template: "%s | HOROLOGY" },
  description: "Discover the HOROLOGY watch collection. Explore considered automatic, quartz and minimalist timepieces.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en-IN"><body><ShopProvider><Header /><main id="main-content">{children}</main><Footer /></ShopProvider></body></html>;
}
