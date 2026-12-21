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
 * Contact, Wishlist, Login and Schedule a Visit remain hidden until their
 * destinations are built.
 */
export const PRIMARY_NAV_LINKS: SiteLink[] = [
  { label: "Home", href: "/" },
  { label: "Properties", href: "/properties" },
  { label: "Projects", href: "/projects" },
  { label: "3D Explorer", href: "/explore-3d" },
  { label: "Virtual Tour", href: "/virtual-tour" },
  { label: "Floor Plans", href: "/floor-plans" },
  { label: "About Us", href: "/about" },
  { label: "Contact Us", href: "/contact" },
];

export const RESIDENCES_LINK: SiteLink = {
  label: "View Residences",
  href: "/#residences",
};

export const SCHEDULE_VISIT_LINK: SiteLink = {
  label: "Schedule a Visit",
  href: "/schedule-visit",
};

/**
 * Working in-page destinations for the Phase 02 homepage.
 * Used by the footer and calls to action; future route links stay hidden.
 */
export const TOOL_NAV_LINKS: SiteLink[] = [
  { label: "Wishlist", href: "/wishlist" },
  { label: "Compare", href: "/compare" },
  { label: "EMI Calculator", href: "/emi-calculator" },
];

export const HOME_SECTION_LINKS: SiteLink[] = [
  { label: "All Properties", href: "/properties" },
  { label: "Property Search", href: "/#properties" },
  { label: "Featured 3D Project", href: "/#project-3d" },
  { label: "Interactive Floor Plans", href: "/floor-plans" },
  { label: "Virtual Interior Tour", href: "/virtual-tour" },
  { label: "Sky Gardens Explorer", href: "/explore-3d" },
  { label: "Amenities", href: "/#amenities" },
  { label: "Location Advantages", href: "/#location" },
  { label: "Contact & Visits", href: "/#contact" },
  { label: "Schedule a Visit", href: "/schedule-visit" },
  { label: "Admin Dashboard", href: "/admin" },
];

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