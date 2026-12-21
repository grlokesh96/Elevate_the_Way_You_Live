import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import {
  AnimatedStat,
  ImageMaskReveal,
  ParallaxLayer,
} from "@/components/animations/gsap-primitives";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/animations/reveal";
import { Container, SectionHeading } from "@/components/layout/container";
import { Button } from "@/components/ui/button";

const PHILOSOPHY = [
  {
    title: "Architecture before ornament",
    text: "Proportion, light and material do the talking. Every fictional Elevora space is imagined to feel calm long after the first impression.",
  },
  {
    title: "Rooted in Hyderabad",
    text: "From the breeze at Gandipet to the energy of Gachibowli, each demonstration address responds to its neighbourhood and climate.",
  },
  {
    title: "Privacy as a luxury",
    text: "Considered arrival sequences, discreet service and homes that reveal themselves slowly, never all at once.",
  },
];

export function AboutSection() {
  return (
    <section id="about" className="scroll-mt-20 bg-midnight py-24 text-ivory sm:py-32">
      <Container>
        <div className="grid gap-16 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <Reveal>
              <SectionHeading
                tone="light"
                eyebrow="About Elevora"
                title="A fictional house with a clear point of view."
              />
            </Reveal>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <Reveal delay={0.08}>
              <p className="font-display text-2xl leading-snug text-ivory sm:text-3xl">
                Elevora is a demonstration luxury real estate brand created to
                explore how architecture, technology and hospitality can meet
                with grace.
              </p>
              <p className="mt-7 text-base leading-8 text-ivory/60">
                We are not a developer, broker or adviser. This second chapter
                turns our design language into an interactive collection: 12
                fictional homes, procedural 3D architecture, in-page search and
                local-only enquiry receipts. No accounts, payments or external
                property services are involved.
              </p>
              <div className="mt-9">
                <Button asChild variant="outline">
                  <Link href="/about">
                    Read our story
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </Reveal>
          </div>
        </div>

        <div className="mt-20 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <AnimatedStat value={12} label="Fictional demo residences" tone="light" />
          <AnimatedStat value={6} label="Property categories" tone="light" />
          <AnimatedStat value={10} label="Hyderabad micro-markets" tone="light" />
          <AnimatedStat value={0} label="Enquiries sent to a server" tone="light" />
        </div>
      </Container>
    </section>
  );
}

export function PhilosophySection() {
  return (
    <section className="overflow-hidden bg-ivory py-24 sm:py-32 lg:py-40">
      <Container>
        <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
          <div className="relative">
            <ImageMaskReveal className="aspect-[4/5] w-full bg-charcoal">
              <ParallaxLayer className="absolute inset-[-8%] h-[116%]" distance={90}>
                <Image
                  src="/images/about-elevora.jpg"
                  alt="Original architectural study of warm ivory stone and bronze screens"
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                />
              </ParallaxLayer>
            </ImageMaskReveal>
            <p className="mt-4 font-sans text-[9px] uppercase tracking-[0.24em] text-stone">
              Original material study · Elevora demonstration
            </p>
          </div>

          <div>
            <Reveal>
              <SectionHeading
                eyebrow="Architectural philosophy"
                title="Designed around the way you live."
                description="A home should be measured not only in square feet, but in the quality of its mornings, its light and its sense of calm."
              />
            </Reveal>
            <StaggerGroup className="mt-12 space-y-9">
              {PHILOSOPHY.map((principle, index) => (
                <StaggerItem key={principle.title}>
                  <article className="grid grid-cols-[2.5rem_1fr] gap-4 border-t border-midnight/15 pt-6">
                    <span className="font-sans text-[10px] tracking-[0.24em] text-stone">
                      0{index + 1}
                    </span>
                    <div>
                      <h3 className="font-display text-2xl text-midnight sm:text-3xl">
                        {principle.title}
                      </h3>
                      <p className="mt-3 text-sm leading-7 text-charcoal/65">
                        {principle.text}
                      </p>
                    </div>
                  </article>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>
        </div>
      </Container>
    </section>
  );
}

export default AboutSection;