import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Box, CalendarDays, MapPin } from "lucide-react";

import { Container, SectionHeading } from "@/components/layout/container";
import { PropertyCard } from "@/components/properties/property-card";
import { Button } from "@/components/ui/button";
import { PROJECT_STATUS_LABELS } from "@/constants/property";
import { PROPERTY_CATEGORY_LABELS } from "@/constants/site";
import {
  AVAILABILITY_COLORS,
  AVAILABILITY_LABELS,
  INVENTORY_PROJECT_ID,
  INVENTORY_TOWERS,
  demoInventoryUnits,
  getInventoryAvailabilityCounts,
  getInventoryPriceRange,
  getInventoryUnitsForTower,
} from "@/data/inventory";
import { demoListings, demoProjects, getProjectBySlug } from "@/data";

export function generateStaticParams() {
  return demoProjects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    return { title: "Project not found" };
  }

  return {
    title: project.name,
    description: `${project.summary} Fictional demonstration project in ${project.location.locality}, Hyderabad.`,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      title: `${project.name} · Elevora`,
      description: project.summary,
      images: [
        {
          url: project.image.src,
          alt: project.image.alt,
        },
      ],
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) notFound();

  const isInventoryProject = project.id === INVENTORY_PROJECT_ID;
  const relatedListings = demoListings.filter(
    (listing) => listing.projectId === project.id,
  );
  const allCounts = getInventoryAvailabilityCounts(demoInventoryUnits);
  const priceRange = getInventoryPriceRange(demoInventoryUnits);

  return (
    <main id="main-content">
      <section className="relative flex min-h-[80svh] items-end overflow-hidden bg-midnight pb-20 pt-40 text-ivory sm:pb-24">
        <Image
          src={project.image.src}
          alt={project.image.alt}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/60 to-midnight/25"
        />
        <Container className="relative">
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-ivory/70 transition-colors hover:text-champagne"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            All projects
          </Link>
          <p className="mt-8 font-sans text-[11px] font-semibold uppercase tracking-[0.32em] text-champagne">
            {PROPERTY_CATEGORY_LABELS[project.category]} · {PROJECT_STATUS_LABELS[project.status]}
          </p>
          <h1 className="mt-5 max-w-5xl font-display text-[clamp(3.2rem,8vw,7rem)] leading-[0.96] [text-wrap:balance]">
            {project.name}
          </h1>
          <p className="mt-6 flex items-center gap-2 text-sm text-ivory/70">
            <MapPin aria-hidden="true" className="h-4 w-4 text-champagne" />
            {project.location.locality}, Hyderabad, Telangana
          </p>
          <p className="mt-6 max-w-2xl text-base leading-8 text-ivory/70 sm:text-lg">
            {project.summary}
          </p>
          <div className="mt-9 flex flex-col gap-4 sm:flex-row">
            {isInventoryProject ? (
              <>
                <Button asChild size="lg">
                  <Link href="/explore-3d?tower=A&floor=12&unit=A-12-03">
                    <Box aria-hidden="true" className="h-4 w-4" />
                    Explore 240 homes in 3D
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/explore-3d?tower=A&floor=12&unit=A-12-03">
                    <CalendarDays aria-hidden="true" className="h-4 w-4" />
                    Schedule a visit
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <Button asChild size="lg">
                  <Link href="/#properties">
                    View demonstration residences
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/#contact">Enquire locally</Link>
                </Button>
              </>
            )}
          </div>
        </Container>
      </section>

      {isInventoryProject ? (
        <>
          <section className="py-24 sm:py-32">
            <Container>
              <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
                <div className="lg:col-span-5">
                  <SectionHeading
                    eyebrow="The development"
                    title="A garden district in the sky."
                  />
                </div>
                <div className="space-y-7 lg:col-span-6 lg:col-start-7">
                  <p className="font-display text-2xl leading-snug text-charcoal sm:text-3xl">
                    Three residential towers rise above shaded courts, a garden
                    clubhouse, resort pool and a connected pedestrian landscape.
                  </p>
                  <p className="text-base leading-8 text-charcoal/70">
                    Sky Gardens is the Phase 03 demonstration masterplan. Its
                    deterministic inventory contains 240 residences: three
                    towers, 20 floors per tower and four apartments per floor.
                    Every apartment has a stable ID such as A-12-03, along with
                    configuration, carpet area, built-up area, facing,
                    availability and indicative pricing.
                  </p>
                  <div className="grid grid-cols-2 gap-6 border-y border-midnight/15 py-7 sm:grid-cols-4">
                    <div>
                      <p className="font-display text-4xl text-midnight">3</p>
                      <p className="mt-2 text-[9px] uppercase tracking-[0.2em] text-stone">
                        Towers
                      </p>
                    </div>
                    <div>
                      <p className="font-display text-4xl text-midnight">20</p>
                      <p className="mt-2 text-[9px] uppercase tracking-[0.2em] text-stone">
                        Floors each
                      </p>
                    </div>
                    <div>
                      <p className="font-display text-4xl text-midnight">240</p>
                      <p className="mt-2 text-[9px] uppercase tracking-[0.2em] text-stone">
                        Residences
                      </p>
                    </div>
                    <div>
                      <p className="font-display text-4xl text-midnight">4</p>
                      <p className="mt-2 text-[9px] uppercase tracking-[0.2em] text-stone">
                        Homes / floor
                      </p>
                    </div>
                  </div>
                  <p className="text-xs leading-6 text-charcoal/55">
                    Indicative fictional price range: ₹{Math.round(priceRange.min / 10_000_000).toFixed(2)} Cr to ₹{Math.round(priceRange.max / 10_000_000).toFixed(2)} Cr. Availability is deterministic and not a live sales feed.
                  </p>
                </div>
              </div>
            </Container>
          </section>

          <section className="bg-[#f1ece3] py-24 sm:py-32">
            <Container>
              <SectionHeading
                eyebrow="Tower collection"
                title="Choose your tower."
                description="Each tower has 20 floors and 80 residences. Open a tower in the explorer to select floors and apartments."
              />
              <div className="mt-14 grid gap-7 lg:grid-cols-3">
                {INVENTORY_TOWERS.map((tower) => {
                  const units = getInventoryUnitsForTower(tower.code);
                  const counts = getInventoryAvailabilityCounts(units);
                  return (
                    <article
                      key={tower.id}
                      className="flex flex-col border border-midnight/12 bg-white p-7 sm:p-8"
                    >
                      <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-stone">
                        Tower {tower.code}
                      </p>
                      <h3 className="mt-4 font-display text-3xl text-midnight sm:text-4xl">
                        {tower.name}
                      </h3>
                      <p className="mt-4 text-sm leading-7 text-charcoal/65">
                        20 floors · Four residences per floor · 80 homes
                      </p>
                      <ul className="mt-6 grid grid-cols-2 gap-3">
                        {(
                          ["available", "sold", "reserved", "unavailable"] as const
                        ).map((status) => (
                          <li
                            key={status}
                            className="flex items-center gap-2 text-xs text-charcoal/70"
                          >
                            <span
                              aria-hidden="true"
                              className="h-2.5 w-2.5 rounded-full"
                              style={{
                                backgroundColor: AVAILABILITY_COLORS[status],
                              }}
                            />
                            {counts[status]} {AVAILABILITY_LABELS[status]}
                          </li>
                        ))}
                      </ul>
                      <div className="mt-auto pt-8">
                        <Button asChild variant="dark" className="w-full">
                          <Link
                            href={`/explore-3d?tower=${tower.code}&floor=12`}
                          >
                            Explore Tower {tower.code}
                            <ArrowRight aria-hidden="true" className="h-4 w-4" />
                          </Link>
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
              <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 border-t border-midnight/15 pt-7">
                <p className="font-sans text-[10px] uppercase tracking-[0.22em] text-stone">
                  Entire development:
                </p>
                <p className="text-xs text-charcoal/70">
                  {allCounts.available} available · {allCounts.sold} sold · {allCounts.reserved} reserved · {allCounts.unavailable} unavailable
                </p>
              </div>
            </Container>
          </section>
        </>
      ) : (
        <section className="py-24 sm:py-32">
          <Container>
            <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-5">
                <SectionHeading
                  eyebrow="The development"
                  title="A considered addition to Hyderabad."
                />
              </div>
              <div className="space-y-7 lg:col-span-6 lg:col-start-7">
                <p className="font-display text-2xl leading-snug text-charcoal sm:text-3xl">
                  {project.summary}
                </p>
                <p className="text-base leading-8 text-charcoal/70">
                  This is one of the fictional demonstration developments in
                  the Elevora portfolio. Detailed tower-by-tower 3D inventory
                  is currently available only for Elevora Sky Gardens; this
                  page presents the project story and its associated sample
                  listings without implying a live booking system.
                </p>
                <Button asChild variant="dark">
                  <Link href="/explore-3d?tower=A&floor=12&unit=A-12-03">
                    <Box aria-hidden="true" className="h-4 w-4" />
                    Visit the Sky Gardens 3D explorer
                  </Link>
                </Button>
              </div>
            </div>

            {relatedListings.length > 0 ? (
              <div className="mt-20">
                <SectionHeading
                  eyebrow="Sample residences"
                  title="Listings from this development."
                  description="These listings are also available in the homepage search and local comparison tools."
                />
                <div className="mt-12 grid gap-7 md:grid-cols-2 xl:grid-cols-3">
                  {relatedListings.map((listing) => (
                    <PropertyCard key={listing.id} listing={listing} />
                  ))}
                </div>
              </div>
            ) : null}
          </Container>
        </section>
      )}

      <section className="bg-midnight py-20 text-ivory sm:py-24">
        <Container className="flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-sans text-[10px] uppercase tracking-[0.3em] text-champagne">
              Demonstration only
            </p>
            <h2 className="mt-4 font-display text-4xl sm:text-5xl">
              Explore at your own pace.
            </h2>
          </div>
          <Button asChild variant="outline" size="lg">
            <Link href="/projects">
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Back to all projects
            </Link>
          </Button>
        </Container>
      </section>
    </main>
  );
}
