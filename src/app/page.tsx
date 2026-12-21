import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowRight } from "lucide-react";

import { Container, SectionHeading } from "@/components/layout/container";
import { ListingCard } from "@/components/properties/listing-card";
import { Button } from "@/components/ui/button";
import {
  PROPERTY_CATEGORIES,
  PROPERTY_CATEGORY_LABELS,
  SITE,
} from "@/constants/site";
import { demoListings } from "@/data";

export const metadata: Metadata = {
  title: `${SITE.name} — ${SITE.tagline}`,
  description:
    "Explore Elevora, a demonstration luxury real estate experience in Hyderabad. Fictional residences, villas and penthouses presented with architectural clarity.",
  alternates: {
    canonical: "/",
  },
};

const PRINCIPLES = [
  {
    title: "Architecture before ornament",
    text: "Proportion, light and material do the talking. Every space is imagined to feel calm long after the first impression.",
  },
  {
    title: "Rooted in Hyderabad",
    text: "From the breeze at Gandipet to the energy of Gachibowli, each fictional address responds to its neighbourhood.",
  },
  {
    title: "Privacy as a luxury",
    text: "Considered arrival sequences, discreet service and homes that reveal themselves slowly, never all at once.",
  },
];

export default function HomePage() {
  return (
    <main id="main-content">
      <section className="relative flex min-h-[100svh] items-end overflow-hidden bg-midnight pb-20 pt-40 text-ivory sm:pb-24">
        <Image
          src="/images/hero-elevora.jpg"
          alt="Cinematic fictional luxury residential tower in Hyderabad at blue hour"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/55 to-midnight/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-midnight/55 via-transparent to-transparent"
        />

        <Container className="relative z-10">
          <div className="max-w-5xl">
            <p className="animate-elevora-rise font-sans text-[11px] font-semibold uppercase tracking-[0.36em] text-champagne">
              Hyderabad · India · Demonstration collection
            </p>
            <h1 className="animate-elevora-rise-delayed mt-7 font-display text-[clamp(3.6rem,9vw,8.5rem)] leading-[0.92] tracking-[-0.015em] [text-wrap:balance]">
              {SITE.tagline}
            </h1>
            <p className="animate-elevora-rise-late mt-8 max-w-xl text-base leading-8 text-ivory/75 sm:text-lg">
              A fictional portfolio of architecture-led homes, presented by
              Elevora as an exercise in quieter, more considered luxury.
            </p>
            <div className="animate-elevora-rise-late mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
              <Button asChild size="lg">
                <Link href="/#residences">
                  Explore residences
                  <ArrowDownRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/about">Our story</Link>
              </Button>
            </div>
          </div>
        </Container>
      </section>

      <section className="py-24 sm:py-32 lg:py-40">
        <Container>
          <div className="grid gap-14 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-5">
              <SectionHeading
                eyebrow="The Elevora point of view"
                title="Luxury, edited to its essentials."
              />
            </div>
            <div className="lg:col-span-6 lg:col-start-7">
              <p className="font-display text-2xl leading-snug text-charcoal sm:text-3xl">
                We believe the most memorable homes are not the loudest. They
                are the ones that hold light beautifully, make space for
                ritual, and feel entirely at ease with their surroundings.
              </p>
              <p className="mt-7 text-base leading-8 text-charcoal/65">
                Elevora is a demonstration brand, not a property broker or
                developer. This first chapter establishes the visual language
                and shared foundation for a future digital residence
                experience — without accounts, payments or external services.
              </p>
            </div>
          </div>

          <div className="mt-20 grid gap-10 border-t border-midnight/15 pt-10 md:grid-cols-3 lg:mt-28">
            {PRINCIPLES.map((principle, index) => (
              <article key={principle.title}>
                <p className="font-sans text-[10px] tracking-[0.28em] text-stone">
                  0{index + 1}
                </p>
                <h3 className="mt-5 font-display text-2xl text-midnight">
                  {principle.title}
                </h3>
                <p className="mt-4 text-sm leading-7 text-charcoal/65">
                  {principle.text}
                </p>
              </article>
            ))}
          </div>
        </Container>
      </section>

      <section id="residences" className="scroll-mt-20 bg-[#f1ece3] py-24 sm:py-32">
        <Container>
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              eyebrow="The demonstration collection"
              title="Residences of quiet distinction."
              description="Three fictional homes across Hyderabad, with indicative prices in Indian Rupees and areas in square feet."
            />
            <p className="max-w-xs border-l-2 border-champagne pl-5 text-xs leading-6 text-charcoal/60">
              Sample data only. These are not real properties, offers or
              investment recommendations.
            </p>
          </div>

          <div className="mt-16 grid gap-x-8 gap-y-16 md:grid-cols-2 xl:grid-cols-3">
            {demoListings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </Container>
      </section>

      <section className="bg-midnight py-24 text-ivory sm:py-32">
        <Container>
          <div className="grid gap-16 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SectionHeading
                tone="light"
                eyebrow="The collection"
                title="One address. Every way to live."
                description="The Elevora collection is planned across six categories. Category pages will appear only when their destinations are ready."
              />
            </div>
            <div className="lg:col-span-6 lg:col-start-7">
              <ul className="border-b border-white/10">
                {PROPERTY_CATEGORIES.map((category, index) => (
                  <li
                    key={category}
                    className="flex items-baseline justify-between gap-6 border-t border-white/10 py-6"
                  >
                    <span className="font-sans text-[10px] tracking-[0.28em] text-champagne">
                      0{index + 1}
                    </span>
                    <span className="flex-1 font-display text-2xl sm:text-3xl">
                      {PROPERTY_CATEGORY_LABELS[category]}
                    </span>
                    <span className="font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                      Future collection
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Container>
      </section>

      <section className="py-24 sm:py-32 lg:py-40">
        <Container>
          <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
            <div className="relative aspect-[4/3] overflow-hidden bg-charcoal">
              <Image
                src="/images/about-elevora.jpg"
                alt="Original architectural study of warm ivory stone, bronze screens and sunlight"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
            <div>
              <SectionHeading
                eyebrow="Our story"
                title="Designed around the way you live."
                description="Elevora begins with a simple idea: a home should be measured not only in square feet, but in the quality of its mornings, its light and its sense of calm."
              />
              <div className="mt-9">
                <Button asChild variant="dark" size="lg">
                  <Link href="/about">
                    Discover Elevora
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </main>
  );
}