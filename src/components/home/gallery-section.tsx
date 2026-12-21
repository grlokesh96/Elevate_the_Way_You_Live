"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { useState } from "react";

import { ImageMaskReveal } from "@/components/animations/gsap-primitives";
import { Reveal } from "@/components/animations/reveal";
import { Container, SectionHeading } from "@/components/layout/container";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const GALLERY = [
  {
    src: "/images/hero-elevora.jpg",
    alt: "Fictional luxury residential tower in Hyderabad at blue hour",
    title: "Blue-hour arrival",
  },
  {
    src: "/images/residence-aurum.jpg",
    alt: "Fictional Aurum Sky residence with illuminated balconies",
    title: "Aurum Sky Residences",
  },
  {
    src: "/images/residences/verde-narsingi.jpg",
    alt: "Fictional Verde villa pool and garden",
    title: "Verde Villas",
  },
  {
    src: "/images/residence-ivory.jpg",
    alt: "Fictional Ivory Crest penthouse interior and terrace",
    title: "Ivory Crest Penthouse",
  },
  {
    src: "/images/residences/meridian-kokapet.jpg",
    alt: "Fictional Meridian Residences in Kokapet",
    title: "Meridian Residences",
  },
  {
    src: "/images/about-elevora.jpg",
    alt: "Original architectural study of stone and bronze",
    title: "Material study",
  },
  {
    src: "/images/residences/skyline-financial-district.jpg",
    alt: "Fictional Skyline Crest penthouse tower at dusk",
    title: "Skyline Crest",
  },
  {
    src: "/images/residences/eden-shamirpet.jpg",
    alt: "Fictional Eden Gardens landscaped plotted community",
    title: "Eden Gardens",
  },
  {
    src: "/images/residences/atelier-hitec-city.jpg",
    alt: "Fictional Atelier Offices in HITEC City",
    title: "Atelier Offices",
  },
  {
    src: "/images/residence-courtyard.jpg",
    alt: "Fictional Courtyard Villas reflecting pool",
    title: "The Courtyard Villas",
  },
];

export function GallerySection() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const active = activeIndex === null ? null : GALLERY[activeIndex];

  const move = (direction: 1 | -1) => {
    setActiveIndex((current) => {
      if (current === null) return 0;
      return (current + direction + GALLERY.length) % GALLERY.length;
    });
  };

  return (
    <section className="bg-[#f1ece3] py-24 sm:py-32">
      <Container>
        <Reveal>
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              eyebrow="Project gallery"
              title="An architecture of light and material."
              description="A demonstration gallery of original Elevora visuals and fictional residences. Select any frame to view it in full."
            />
            <p className="font-sans text-[10px] uppercase tracking-[0.24em] text-stone">
              {GALLERY.length} original frames
            </p>
          </div>
        </Reveal>

        <div className="mt-14 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {GALLERY.map((item, index) => (
            <button
              key={item.src}
              type="button"
              onClick={() => setActiveIndex(index)}
              className={cn(
                "group relative overflow-hidden bg-charcoal text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne",
                index === 0 || index === 6
                  ? "col-span-2 row-span-2 aspect-square"
                  : "aspect-[4/5]",
              )}
              aria-label={`Open gallery image: ${item.title}`}
            >
              <ImageMaskReveal className="absolute inset-0 h-full">
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="(min-width: 768px) 25vw, 50vw"
                  className="object-cover transition-transform duration-[1100ms] ease-out group-hover:scale-105"
                />
              </ImageMaskReveal>
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-midnight/80 via-transparent to-transparent opacity-80 transition-opacity group-hover:opacity-100"
              />
              <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-ivory sm:p-5">
                <span className="font-display text-lg leading-tight sm:text-2xl">
                  {item.title}
                </span>
                <Expand aria-hidden="true" className="h-4 w-4 shrink-0 text-champagne" />
              </span>
            </button>
          ))}
        </div>
      </Container>

      <Dialog
        open={activeIndex !== null}
        onOpenChange={(open) => {
          if (!open) setActiveIndex(null);
        }}
      >
        <DialogContent className="max-w-6xl border-none bg-midnight p-0 text-ivory">
          {active ? (
            <>
              <div className="relative aspect-[16/10] w-full bg-charcoal">
                <Image
                  src={active.src}
                  alt={active.alt}
                  fill
                  sizes="90vw"
                  className="object-contain"
                />
              </div>
              <div className="flex items-center justify-between gap-5 px-6 py-5 sm:px-8">
                <DialogHeader>
                  <DialogTitle className="font-display text-2xl text-ivory sm:text-3xl">
                    {active.title}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-ivory/55">
                    Original Elevora demonstration asset · {activeIndex! + 1} / {GALLERY.length}
                  </DialogDescription>
                </DialogHeader>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => move(-1)}
                    aria-label="Previous gallery image"
                    className="inline-flex h-11 w-11 items-center justify-center border border-white/20 text-ivory transition-colors hover:border-champagne hover:text-champagne"
                  >
                    <ChevronLeft aria-hidden="true" className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(1)}
                    aria-label="Next gallery image"
                    className="inline-flex h-11 w-11 items-center justify-center border border-white/20 text-ivory transition-colors hover:border-champagne hover:text-champagne"
                  >
                    <ChevronRight aria-hidden="true" className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}

export default GallerySection;