import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Container, SectionHeading } from "@/components/layout/container";
import { ProjectsIndexClient } from "@/components/projects/projects-index-client";
import { Button } from "@/components/ui/button";
import { demoProjects } from "@/data";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Explore fictional Elevora residential and commercial developments across Hyderabad, including the 240-home interactive Sky Gardens masterplan.",
  alternates: {
    canonical: "/projects",
  },
};

export default function ProjectsPage() {
  return (
    <main id="main-content">
      <section className="bg-midnight pb-20 pt-36 text-ivory sm:pb-24 sm:pt-44">
        <Container>
          <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.34em] text-champagne">
            Elevora · Developments
          </p>
          <h1 className="mt-7 max-w-5xl font-display text-[clamp(3.4rem,8vw,7rem)] leading-[0.96] [text-wrap:balance]">
            Projects of quiet ambition.
          </h1>
          <p className="mt-8 max-w-2xl text-base leading-8 text-ivory/65 sm:text-lg">
            Thirteen fictional developments across Hyderabad. Sky Gardens opens
            a complete interactive inventory of three towers, 20 floors per
            tower and four homes per floor.
          </p>
          <div className="mt-10">
            <Button asChild variant="outline" size="lg">
              <Link href="/explore-3d?tower=A&floor=12&unit=A-12-03">
                Open the 3D explorer
              </Link>
            </Button>
          </div>
        </Container>
      </section>

      <section className="py-20 sm:py-24">
        <Container>
          <SectionHeading
            eyebrow="The demonstration portfolio"
            title="Find a development worth exploring."
            description="All projects, residences, prices and availability are fictional. Each card leads to a working project page; only Sky Gardens has a full 240-home 3D inventory."
          />
          <ProjectsIndexClient projects={demoProjects} />
        </Container>
      </section>

      <section className="border-t border-midnight/10 bg-[#f1ece3] py-16">
        <Container className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-2xl text-sm leading-7 text-charcoal/65">
            Looking for individual residences instead? The homepage search
            filters all 12 fictional Elevora listings with local-only
            enquiries.
          </p>
          <Button asChild variant="dark">
            <Link href="/#properties">
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Search residences
            </Link>
          </Button>
        </Container>
      </section>
    </main>
  );
}
