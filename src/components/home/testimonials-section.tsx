"use client";

import { Quote } from "lucide-react";

import { Reveal, StaggerGroup, StaggerItem } from "@/components/animations/reveal";
import { Container, SectionHeading } from "@/components/layout/container";
import { useAdminDataStore } from "@/store/use-admin-data-store";

export function TestimonialsSection() {
  const testimonials = useAdminDataStore((state) => state.testimonials).filter(
    (testimonial) => testimonial.isPublished,
  );

  return (
    <section className="bg-ivory py-24 sm:py-32">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="Sample customer voices"
            title="Designed for how home should feel."
            description="The following testimonials are written for demonstration. The people and experiences are entirely fictional."
          />
        </Reveal>

        <StaggerGroup className="mt-14 grid gap-8 lg:grid-cols-3">
          {testimonials.map((testimonial) => (
            <StaggerItem key={testimonial.id} className="h-full">
              <figure className="flex h-full flex-col border-t border-midnight/20 pt-7">
                <Quote aria-hidden="true" className="h-7 w-7 text-champagne" strokeWidth={1.2} />
                <blockquote className="mt-6 flex-1 font-display text-2xl leading-snug text-charcoal">
                  “{testimonial.quote}”
                </blockquote>
                <figcaption className="mt-8">
                  <p className="font-sans text-xs font-semibold uppercase tracking-[0.2em] text-midnight">
                    {testimonial.name}
                  </p>
                  <p className="mt-2 text-xs text-stone">{testimonial.context}</p>
                </figcaption>
              </figure>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </Container>
    </section>
  );
}

export default TestimonialsSection;