"use client";

import Image from "next/image";
import { ArrowRight, Box } from "lucide-react";

import { Reveal, StaggerGroup, StaggerItem } from "@/components/animations/reveal";
import { Container, SectionHeading } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import { PROJECT_STATUS_LABELS } from "@/constants/property";
import { getProjectById } from "@/data";
import { filterByLocation } from "@/lib/enquiry-events";

const DEVELOPMENTS = [
  {
    id: "project-elevora-sky-gardens",
    label: "Open the 3D explorer",
    href: "/explore-3d?tower=A&floor=12&unit=A-12-03",
  },
  { id: "project-aurum-sky", label: "Explore the 3D project", href: "#project-3d" },
  { id: "project-courtyard-villas", label: "View Gandipet residences", href: null },
  { id: "project-ivory-crest", label: "View Jubilee Hills residences", href: null },
];

export function DevelopmentsSection() {
  return (
    <section id="developments" className="scroll-mt-20 bg-ivory py-24 sm:py-32">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="Featured developments"
            title="Three addresses. One design language."
            description="A sample of fictional Elevora developments across high-rise, villa and penthouse living."
          />
        </Reveal>

        <StaggerGroup className="mt-14 grid gap-8 lg:grid-cols-3">
          {DEVELOPMENTS.map((development, index) => {
            const project = getProjectById(development.id);
            if (!project) return null;

            return (
              <StaggerItem key={project.id} className="h-full">
                <article className="group flex h-full flex-col">
                  <div className="relative aspect-[4/5] overflow-hidden bg-charcoal">
                    <Image
                      src={project.image.src}
                      alt={project.image.alt}
                      fill
                      sizes="(min-width: 1024px) 33vw, 100vw"
                      className="object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-midnight/85 via-transparent to-transparent"
                    />
                    <span className="absolute left-5 top-5 bg-midnight/80 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.22em] text-champagne">
                      Development 0{index + 1}
                    </span>
                    <div className="absolute inset-x-0 bottom-0 p-6 text-ivory">
                      <p className="font-sans text-[9px] uppercase tracking-[0.26em] text-champagne">
                        {PROJECT_STATUS_LABELS[project.status]}
                      </p>
                      <h3 className="mt-3 font-display text-3xl leading-tight sm:text-4xl">
                        {project.name}
                      </h3>
                      <p className="mt-2 text-xs text-ivory/65">
                        {project.location.locality}, Hyderabad
                      </p>
                    </div>
                  </div>
                  <p className="mt-6 text-sm leading-7 text-charcoal/65">
                    {project.summary}
                  </p>
                  <div className="mt-6">
                    {development.href ? (
                      <Button asChild variant="dark">
                        <a href={development.href}>
                          <Box aria-hidden="true" className="h-4 w-4" />
                          {development.label}
                        </a>
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="dark"
                        onClick={() => filterByLocation(project.location.locality)}
                      >
                        {development.label}
                        <ArrowRight aria-hidden="true" className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </article>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      </Container>
    </section>
  );
}

export default DevelopmentsSection;