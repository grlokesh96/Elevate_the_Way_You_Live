import type { Metadata } from "next";

import { AboutSection, PhilosophySection } from "@/components/home/about-section";
import { AmenitiesSection } from "@/components/home/amenities-section";
import { CompareTray } from "@/components/home/compare-tray";
import { ContactSection } from "@/components/home/contact-section";
import { DevelopmentsSection } from "@/components/home/developments-section";
import { FaqSection } from "@/components/home/faq-section";
import { FeaturedProject } from "@/components/home/featured-project";
import { FeaturedPropertiesSection } from "@/components/home/featured-properties-section";
import { GallerySection } from "@/components/home/gallery-section";
import { HeroSection } from "@/components/home/hero-section";
import { LocationSection } from "@/components/home/location-section";
import { PropertySearchSection } from "@/components/home/property-search-section";
import { TestimonialsSection } from "@/components/home/testimonials-section";
import { SITE } from "@/constants/site";

export const metadata: Metadata = {
  title: `${SITE.name} — ${SITE.tagline}`,
  description:
    "Explore Elevora, an interactive demonstration of 12 fictional luxury residences in Hyderabad with procedural 3D architecture, in-page search and local-only enquiries.",
  alternates: {
    canonical: "/",
  },
};

export default function HomePage() {
  return (
    <main id="main-content">
      <HeroSection />
      <PropertySearchSection />
      <FeaturedPropertiesSection />
      <FeaturedProject />
      <AmenitiesSection />
      <LocationSection />
      <DevelopmentsSection />
      <AboutSection />
      <PhilosophySection />
      <GallerySection />
      <TestimonialsSection />
      <FaqSection />
      <ContactSection />
      <CompareTray />
    </main>
  );
}
