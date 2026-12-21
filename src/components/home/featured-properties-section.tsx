import { ArrowDownRight } from "lucide-react";

import { Reveal } from "@/components/animations/reveal";
import { Container, SectionHeading } from "@/components/layout/container";
import { PropertyCard } from "@/components/properties/property-card";
import { Button } from "@/components/ui/button";
import { getFeaturedListings } from "@/data";

export function FeaturedPropertiesSection() {
  const featured = getFeaturedListings();

  return (
    <section
      id="residences"
      className="scroll-mt-20 bg-[#f1ece3] py-24 sm:py-32"
    >
      <Container>
        <Reveal>
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              eyebrow="Featured properties"
              title="Residences of quiet distinction."
              description="A curated selection from the 12 fictional Elevora listings, with galleries, local wishlists, comparison and procedural 3D previews."
            />
            <Button asChild variant="dark">
              <a href="#properties">
                Search all 12 residences
                <ArrowDownRight aria-hidden="true" className="h-4 w-4" />
              </a>
            </Button>
          </div>
        </Reveal>

        <div className="mt-14 grid gap-7 md:grid-cols-2 xl:grid-cols-3">
          {featured.map((listing) => (
            <PropertyCard key={listing.id} listing={listing} />
          ))}
        </div>
      </Container>
    </section>
  );
}

export default FeaturedPropertiesSection;