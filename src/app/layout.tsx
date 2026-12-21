import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { SmoothScroll } from "@/components/animations/smooth-scroll";
import { AuthProvider } from "@/components/auth/auth-provider";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { OfflineIndicator } from "@/components/layout/offline-indicator";
import { AdminContentSynchronizer } from "@/components/seo/admin-content-synchronizer";
import { ServiceWorkerRegistration } from "@/components/seo/service-worker-registration";
import { SITE } from "@/constants/site";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: {
    default: `${SITE.name} — ${SITE.tagline}`,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: [
    "Elevora",
    "luxury real estate Hyderabad",
    "luxury apartments Hyderabad",
    "premium villas Hyderabad",
    "penthouses Hyderabad",
    "demonstration real estate website",
  ],
  authors: [{ name: "Elevora Demonstration Team" }],
  creator: "Elevora Demonstration Team",
  publisher: "Elevora",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    title: `${SITE.name} — ${SITE.tagline}`,
    description: SITE.description,
    siteName: SITE.name,
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/images/hero-elevora.jpg",
        width: 1672,
        height: 941,
        alt: "Elevora architectural demonstration residence in Hyderabad",
      },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0B0B0B",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body className="min-h-screen bg-ivory font-sans text-midnight antialiased">
        <SmoothScroll />
        <ServiceWorkerRegistration />
        <AdminContentSynchronizer />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-champagne focus:px-5 focus:py-3 focus:font-sans focus:text-xs focus:font-semibold focus:uppercase focus:tracking-[0.18em] focus:text-midnight"
        >
          Skip to main content
        </a>
        <AuthProvider>
          <SiteHeader />
          {children}
          <SiteFooter />
          <OfflineIndicator />
        </AuthProvider>
      </body>
    </html>
  );
}