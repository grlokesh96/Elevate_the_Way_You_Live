import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Box } from "lucide-react";

import { Container, SectionHeading } from "@/components/layout/container";
import { PropertyCatalogue } from "@/components/properties/property-catalogue";
import { Button } from "@/components/ui/button";
import { demoListings } from "@/data";

export const metadata: Metadata = {
  title: "Properties",
  description:
    "Browse 15 fictional Elevora residences across Hyderabad with filters, sorting, grid, list and map views, local wishlists, comparison and EMI estimates.",
  alternates: {
    canonical: "/properties",
  },
};

export default function PropertiesPage() {
  return (
    <main id="main-content">
      <section className="bg-midnight pb-16 pt-36 text-ivory sm:pb-20 sm:pt-44">
        <Container>
          <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.34em] text-champagne">
            Elevora · Property collection
          </p>
          <h1 className="mt-7 max-w-5xl font-display text-[clamp(3.4rem,8vw,7rem)] leading-[0.96] [text-wrap:balance]">
            Find your Elevora address.
          </h1>
          <p className="mt-8 max-w-2xl text-base leading-8 text-ivory/65 sm:text-lg">
            Fifteen fictional homes, plots and workplaces across Hyderabad.
            Filter by budget, configuration, possession and amenities; sort by
            price, newest or area; then save a local shortlist.
          </p>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/explore-3d?tower=A&floor=12&unit=A-12-03">
                <Box aria-hidden="true" className="h-4 w-4" />
                Explore Sky Gardens in 3D
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/projects">
                <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                View all projects
              </Link>
            </Button>
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="The demonstration collection"
            title="Search with intention."
            description="Every property, price, image, configuration and contact detail is fictional. Filter URLs can be shared, and your browser back button restores the same view."
          />
          <div className="mt-12">
            <PropertyCatalogue listings={demoListings} />
          </div>
        </Container>
      </section>
    </main>
  );
}
