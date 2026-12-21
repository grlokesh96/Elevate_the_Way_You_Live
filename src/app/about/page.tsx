import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Container, SectionHeading } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import { SITE } from "@/constants/site";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Discover Elevora, a fictional luxury real estate brand rooted in Hyderabad. Our story, design principles and demonstration purpose.",
  alternates: {
    canonical: "/about",
  },
};

const VALUES = [
  {
    title: "Considered, never conspicuous",
    text: "We favour enduring materials, natural light and thoughtful proportions over short-lived spectacle.",
  },
  {
    title: "Local in every detail",
    text: "Hyderabad is not a backdrop. Its climate, culture and neighbourhoods shape the way we imagine every residence.",
  },
  {
    title: "Honest by design",
    text: "This phase is a demonstration. We label fictional data clearly and open only the pages that genuinely work.",
  },
];

export default function AboutPage() {
  return (
    <main id="main-content">
      <section className="relative overflow-hidden bg-midnight pb-20 pt-40 text-ivory sm:pb-28 sm:pt-48">
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-0 hidden w-1/3 bg-gradient-to-l from-champagne/10 to-transparent lg:block"
        />
        <Container className="relative">
          <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.34em] text-champagne">
            About Elevora
          </p>
          <h1 className="mt-7 max-w-5xl font-display text-[clamp(3.4rem,8vw,7.5rem)] leading-[0.95] [text-wrap:balance]">
            A sense of place.
            <span className="block text-champagne">A way of living.</span>
          </h1>
          <p className="mt-8 max-w-2xl text-base leading-8 text-ivory/65 sm:text-lg">
            Elevora is a fictional luxury real estate house created to explore
            how architecture, technology and hospitality can meet with grace.
          </p>
        </Container>
      </section>

      <section className="py-24 sm:py-32">
        <Container>
          <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              <SectionHeading
                eyebrow="Our story"
                title="A quieter expression of luxury."
              />
            </div>
            <div className="space-y-7 lg:col-span-6 lg:col-start-7">
              <p className="font-display text-2xl leading-snug text-charcoal sm:text-3xl">
                The name Elevora is imagined as a promise: to elevate not only
                where you live, but how each day unfolds within it.
              </p>
              <p className="text-base leading-8 text-charcoal/70">
                This demonstration brand is rooted in Hyderabad — a city of
                layered history, ambitious new districts and a generous indoor
                and outdoor life. Our fictional collection draws on addresses
                from Jubilee Hills and Gachibowli to Gandipet, always placing
                climate, context and comfort ahead of convention.
              </p>
              <p className="text-base leading-8 text-charcoal/70">
                Phase 01 is intentionally focused. It establishes the brand,
                the responsive navigation shell, shared property data types
                and the pages required to begin a trustworthy conversation.
                Future residences, projects, virtual tours and visit scheduling
                will be introduced only when they are complete.
              </p>
              <div
                role="note"
                aria-label="Demonstration notice"
                className="border-l-2 border-champagne pl-6"
              >
                <p className="text-sm leading-7 text-charcoal/70">
                  Elevora is not a real estate developer, broker or adviser.
                  All properties, projects, prices, dimensions and contact
                  details on this website are fictional and for demonstration
                  only.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="bg-[#f1ece3] py-24 sm:py-32">
        <Container>
          <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
            <div className="relative aspect-[4/3] overflow-hidden bg-charcoal lg:order-2">
              <Image
                src="/images/about-elevora.jpg"
                alt="Architectural detail showing crafted stone and bronze screens"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="lg:order-1">
              <SectionHeading
                eyebrow="What guides us"
                title="Made with intent. Kept with care."
                description="Our design principles are simple enough to remember and demanding enough to matter."
              />
              <div className="mt-12 space-y-10">
                {VALUES.map((value, index) => (
                  <article
                    key={value.title}
                    className="grid grid-cols-[2.5rem_1fr] gap-4 border-t border-midnight/15 pt-6"
                  >
                    <span className="font-sans text-[10px] tracking-[0.24em] text-stone">
                      0{index + 1}
                    </span>
                    <div>
                      <h3 className="font-display text-2xl text-midnight">
                        {value.title}
                      </h3>
                      <p className="mt-3 text-sm leading-7 text-charcoal/65">
                        {value.text}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="bg-midnight py-20 text-ivory sm:py-24">
        <Container className="flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-sans text-[10px] uppercase tracking-[0.3em] text-champagne">
              The demonstration collection
            </p>
            <h2 className="mt-4 font-display text-4xl sm:text-5xl">
              See the Elevora point of view.
            </h2>
          </div>
          <Button asChild variant="outline" size="lg">
            <Link href="/#residences">
              View residences
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </Button>
        </Container>
      </section>
    </main>
  );
}