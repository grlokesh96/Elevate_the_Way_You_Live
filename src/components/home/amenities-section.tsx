import Image from "next/image";

import { ImageMaskReveal } from "@/components/animations/gsap-primitives";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/animations/reveal";
import { Container, SectionHeading } from "@/components/layout/container";
import { AMENITY_SHOWCASE } from "@/data/home-content";
import { cn } from "@/lib/utils";

export function AmenitiesSection() {
  return (
    <section id="amenities" className="scroll-mt-20 bg-[#f1ece3] py-24 sm:py-32">
      <Container>
        <Reveal>
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              eyebrow="Life at Elevora"
              title="Amenities for unhurried days."
              description="A demonstration collection of everyday rituals — from a morning swim to an evening walk beneath mature trees."
            />
            <p className="max-w-xs border-l-2 border-champagne pl-5 text-xs leading-6 text-charcoal/60">
              Amenities vary by fictional development and are shown for design
              illustration only.
            </p>
          </div>
        </Reveal>

        <StaggerGroup className="mt-14 grid auto-rows-[260px] grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AMENITY_SHOWCASE.map((amenity) => (
            <StaggerItem
              key={amenity.id}
              className={cn(
                "h-full",
                amenity.span === "wide" && "sm:col-span-2",
                amenity.span === "tall" && "sm:row-span-2",
              )}
            >
              <article className="group relative h-full overflow-hidden bg-charcoal">
                <ImageMaskReveal className="absolute inset-0 h-full">
                  <Image
                    src={amenity.image}
                    alt={amenity.alt}
                    fill
                    sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-105"
                  />
                </ImageMaskReveal>
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-midnight/90 via-midnight/25 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-6 text-ivory">
                  <h3 className="font-display text-2xl sm:text-3xl">
                    {amenity.title}
                  </h3>
                  <p className="mt-2 max-w-md text-xs leading-6 text-ivory/65">
                    {amenity.description}
                  </p>
                </div>
              </article>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </Container>
    </section>
  );
}

export default AmenitiesSection;