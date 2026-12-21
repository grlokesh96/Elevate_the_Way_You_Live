import type { PropertyCategory } from "@/types";

export const SITE = {
  name: "Elevora",
  tagline: "Elevate the Way You Live.",
  description:
    "Elevora is a demonstration luxury real estate website for Hyderabad, India — architecture-led residences, villas, plots and penthouses.",
  location: "Hyderabad, India",
  /** Reserved `.example` addresses keep the fictional contact details safe. */
  email: "hello@elevora.example",
  phone: "+91 40 0000 0000",
} as const;

export interface SiteLink {
  label: string;
  href: string;
}

/**
 * Only routes that exist in the current phase are exposed.
 * Properties, Projects, Virtual Tour, Contact, Wishlist, Login and
 * Schedule a Visit remain hidden until their destinations are built.
 */
export const PRIMARY_NAV_LINKS: SiteLink[] = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
];

export const RESIDENCES_LINK: SiteLink = {
  label: "View Residences",
  href: "/#residences",
};

export const LEGAL_NAV_LINKS: SiteLink[] = [
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms", href: "/terms" },
];

export const PROPERTY_CATEGORY_LABELS: Record<PropertyCategory, string> = {
  "luxury-apartment": "Luxury Apartments",
  "premium-villa": "Premium Villas",
  "gated-community": "Gated Communities",
  "residential-plot": "Residential Plots",
  "commercial-property": "Commercial Properties",
  penthouse: "Penthouses",
};

export const PROPERTY_CATEGORIES = Object.keys(
  PROPERTY_CATEGORY_LABELS,
) as PropertyCategory[];

export const DEMO_NOTICE =
  "Demonstration website — every residence, project, price and contact detail is fictional.";