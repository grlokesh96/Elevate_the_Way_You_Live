import { ArrowDown, ArrowDownRight, Box } from "lucide-react";
import Link from "next/link";

import { Hero3D } from "@/components/3d/hero-3d";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import { SITE } from "@/constants/site";

export function HeroSection() {
  return (
    <section
      aria-label="Elevora cinematic introduction"
      className="relative flex min-h-[100svh] items-end overflow-hidden bg-midnight pb-24 pt-40 text-ivory"
    >
      <Hero3D />

      <Container className="relative z-10">
        <div className="max-w-5xl">
          <p className="animate-elevora-rise font-sans text-[11px] font-semibold uppercase tracking-[0.36em] text-champagne">
            Hyderabad · India · Demonstration collection
          </p>
          <h1 className="animate-elevora-rise-delayed mt-7 font-display text-[clamp(3.6rem,9vw,8.5rem)] leading-[0.92] tracking-[-0.015em] [text-wrap:balance]">
            {SITE.tagline}
          </h1>
          <p
            id="elevora-hero-subtitle"
            className="animate-elevora-rise-late mt-8 max-w-xl text-base leading-8 text-ivory/75 sm:text-lg"
          >
            Discover thoughtfully designed homes that redefine modern luxury.
          </p>
          <div className="animate-elevora-rise-late mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Button asChild size="lg">
              <Link href="/properties">
                Explore Properties
                <ArrowDownRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <a href="#project-3d">
                <Box aria-hidden="true" className="h-4 w-4" />
                Experience in 3D
              </a>
            </Button>
          </div>
        </div>
      </Container>

      <a
        href="#properties"
        className="absolute bottom-7 left-1/2 z-20 hidden -translate-x-1/2 flex-col items-center gap-3 text-ivory/60 transition-colors hover:text-champagne sm:flex"
        aria-label="Scroll to property search"
      >
        <span className="font-sans text-[9px] uppercase tracking-[0.34em]">
          Scroll
        </span>
        <span className="relative block h-12 w-px overflow-hidden bg-white/20">
          <span className="elevora-scroll-dot absolute left-0 top-0 h-4 w-px bg-champagne" />
        </span>
        <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
      </a>
    </section>
  );
}

export default HeroSection;