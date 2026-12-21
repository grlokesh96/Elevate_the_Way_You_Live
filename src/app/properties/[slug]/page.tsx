import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bath,
  BedDouble,
  Box,
  CalendarDays,
  Check,
  Compass,
  Download,
  ExternalLink,
  MapPin,
  Maximize2,
  ShieldCheck,
} from "lucide-react";

import { Container, SectionHeading } from "@/components/layout/container";
import { PropertyCard } from "@/components/properties/property-card";
import {
  BrochureDownload,
  ConstructionProgress,
  MasterPlan,
  NearbyLandmarks,
  PaymentPlanTable,
  SpecificationsList,
} from "@/components/properties/property-detail-sections";
import { EmiCalculator } from "@/components/properties/emi-calculator";
import { PropertyToolActions } from "@/components/properties/property-tool-actions";
import {
  ContactAgentButton,
  ScheduleVisitButton,
  WhatsAppEnquiryButton,
} from "@/components/properties/property-actions";
import { PropertyExperiences } from "@/components/properties/property-experiences";
import { PropertyGallery } from "@/components/properties/property-gallery";
import { PropertyMap } from "@/components/properties/property-map";
import {
  RecentlyViewedRecorder,
  RecentlyViewedSection,
} from "@/components/properties/recently-viewed";
import { Button } from "@/components/ui/button";
import { AMENITY_LABELS } from "@/constants/amenities";
import { PROJECT_STATUS_LABELS } from "@/constants/property";
import { PROPERTY_CATEGORY_LABELS } from "@/constants/site";
import {
  demoListings,
  getListingBySlug,
  getProjectById,
} from "@/data";
import { getListingDetail } from "@/data/listing-details";
import { getListingWalkthrough } from "@/lib/listing-walkthrough";
import { formatAreaSqft, formatInr, formatInrCrore } from "@/lib/utils";

export function generateStaticParams() {
  return demoListings.map((listing) => ({ slug: listing.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const listing = getListingBySlug(slug);

  if (!listing) {
    return {
      title: "Property not found",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: listing.title,
    description: `${listing.summary} Fictional demonstration property in ${listing.location.locality}, Hyderabad. Price ${formatInrCrore(listing.priceInr)}.`,
    alternates: { canonical: `/properties/${listing.slug}` },
    openGraph: {
      title: `${listing.title} · Elevora`,
      description: listing.summary,
      images: [
        {
          url: listing.image.src,
          width: 1448,
          height: 1086,
          alt: listing.image.alt,
        },
      ],
    },
  };
}

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const listing = getListingBySlug(slug);

  if (!listing) notFound();

  const detail = getListingDetail(listing);
  const project = listing.projectId ? getProjectById(listing.projectId) : null;
  const { unit, rooms } = getListingWalkthrough(listing);
  const similar = demoListings
    .filter(
      (candidate) =>
        candidate.id !== listing.id &&
        (candidate.category === listing.category ||
          candidate.location.locality === listing.location.locality),
    )
    .slice(0, 3);

  const statusLabel =
    listing.status === "under-offer"
      ? "Under offer"
      : listing.status === "sold"
        ? "Sold"
        : "Available";

  const galleryImages =
    listing.gallery.length > 0 ? listing.gallery : [listing.image];

  const sections = [
    { href: "#overview", label: "Overview" },
    { href: "#experience", label: "3D & Walkthrough" },
    { href: "#amenities", label: "Amenities" },
    { href: "#specifications", label: "Specifications" },
    { href: "#location", label: "Location" },
    { href: "#pricing", label: "Pricing" },
    { href: "#emi", label: "EMI" },
    { href: "#brochure", label: "Brochure" },
  ];

  return (
    <main id="main-content">
      <RecentlyViewedRecorder listingId={listing.id} />
      <PropertyGallery images={galleryImages} propertyName={listing.title} />

      <section className="bg-midnight pb-14 pt-10 text-ivory sm:pb-18">
        <Container>
          <div className="flex flex-wrap items-center gap-3 text-[10px] uppercase tracking-[0.22em] text-ivory/55">
            <Link href="/properties" className="transition-colors hover:text-champagne">
              Properties
            </Link>
            <span aria-hidden="true">/</span>
            <span>{listing.location.locality}</span>
            <span aria-hidden="true">/</span>
            <span className="text-champagne">{listing.id}</span>
          </div>

          <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-3">
                <span className="bg-champagne px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.22em] text-midnight">
                  Demonstration listing
                </span>
                <span className="border border-white/20 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.22em] text-ivory/75">
                  {statusLabel}
                </span>
                <span className="border border-white/20 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.22em] text-ivory/75">
                  {PROJECT_STATUS_LABELS[listing.constructionStatus]}
                </span>
              </div>
              <h1 className="mt-6 font-display text-[clamp(3rem,7vw,6rem)] leading-[0.98] [text-wrap:balance]">
                {listing.title}
              </h1>
              <p className="mt-5 flex flex-wrap items-center gap-2 text-sm text-ivory/65">
                <MapPin aria-hidden="true" className="h-4 w-4 text-champagne" />
                {listing.location.locality}, Hyderabad, Telangana
                {listing.location.postalCode
                  ? ` · ${listing.location.postalCode}`
                  : ""}
              </p>
              {project ? (
                <Link
                  href={`/projects/${project.slug}`}
                  className="mt-4 inline-flex items-center gap-2 border-b border-champagne pb-1 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-champagne transition-colors hover:text-ivory"
                >
                  Part of {project.name}
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
              ) : null}
            </div>
            <div className="lg:col-span-4">
              <p className="font-sans text-[10px] uppercase tracking-[0.28em] text-stone">
                Indicative price
              </p>
              <p className="mt-3 font-display text-5xl text-champagne sm:text-6xl">
                {formatInrCrore(listing.priceInr)}
              </p>
              <p className="mt-2 font-sans text-lg text-ivory">
                {formatInr(listing.priceInr)}
              </p>
              <p className="mt-2 text-xs text-ivory/45">
                Before taxes and registration · Fictional price
              </p>
            </div>
          </div>

          <dl className="mt-10 grid gap-5 border-y border-white/12 py-7 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="flex items-center gap-2 font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                <BedDouble aria-hidden="true" className="h-4 w-4" />
                Configuration
              </dt>
              <dd className="mt-2 font-display text-2xl">
                {listing.bedrooms ? `${listing.bedrooms} BHK` : "Land / Office"}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                <Bath aria-hidden="true" className="h-4 w-4" />
                Bathrooms
              </dt>
              <dd className="mt-2 font-display text-2xl">
                {listing.bathrooms ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                <Maximize2 aria-hidden="true" className="h-4 w-4" />
                Built-up area
              </dt>
              <dd className="mt-2 font-display text-2xl">
                {formatAreaSqft(listing.areaSqft)}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                <Compass aria-hidden="true" className="h-4 w-4" />
                Possession
              </dt>
              <dd className="mt-2 font-display text-2xl">
                {listing.possessionLabel}
              </dd>
            </div>
          </dl>
        </Container>
      </section>

      <div className="sticky top-20 z-30 border-b border-midnight/10 bg-ivory/95 backdrop-blur-md">
        <Container>
          <nav
            aria-label="Property sections"
            className="flex gap-1 overflow-x-auto py-3"
          >
            {sections.map((section) => (
              <a
                key={section.href}
                href={section.href}
                className="shrink-0 px-4 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.2em] text-charcoal/60 transition-colors hover:bg-midnight hover:text-ivory"
              >
                {section.label}
              </a>
            ))}
          </nav>
        </Container>
      </div>

      <section id="overview" className="scroll-mt-36 py-20 sm:py-24">
        <Container>
          <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-7">
              <SectionHeading
                eyebrow="Property overview"
                title="Space, light and a sense of ease."
              />
              <p className="mt-7 text-base leading-8 text-charcoal/75">
                {listing.description}
              </p>
              <p className="mt-5 text-base leading-8 text-charcoal/70">
                {listing.summary}
              </p>

              <div className="mt-10">
                <h3 className="font-display text-2xl text-midnight">
                  Residence highlights
                </h3>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                  {listing.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-3 border-b border-midnight/10 pb-4 text-sm text-charcoal/75"
                    >
                      <Check
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-champagne"
                      />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <aside className="lg:col-span-5">
              <div className="border border-midnight/15 bg-white p-6 sm:p-8">
                <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-stone">
                  Demonstration actions
                </p>
                <h2 className="mt-3 font-display text-3xl text-midnight">
                  Explore or enquire locally.
                </h2>
                <div className="mt-7">
                  <PropertyToolActions listing={listing} />
                </div>
                <div className="mt-5 space-y-3 border-t border-midnight/12 pt-5">
                  <ScheduleVisitButton listing={listing} />
                  <ContactAgentButton listing={listing} agent={detail.agent} />
                  <WhatsAppEnquiryButton listing={listing} />
                </div>
                <p className="mt-5 text-xs leading-6 text-charcoal/55">
                  Visit and agent forms save locally only. WhatsApp opens a
                  share sheet with a demo message; no recipient, agent or
                  fictional phone number is used.
                </p>
                <div className="mt-7 border-t border-midnight/12 pt-6">
                  <p className="font-sans text-[10px] uppercase tracking-[0.22em] text-stone">
                    Fictional agent
                  </p>
                  <p className="mt-3 text-sm text-midnight">
                    {detail.agent.name}
                  </p>
                  <p className="mt-1 text-xs text-charcoal/60">
                    {detail.agent.role} · {detail.agent.phone} · Not connected
                  </p>
                  <p className="mt-1 text-xs text-charcoal/60">
                    {detail.agent.email} · Not monitored
                  </p>
                </div>
              </div>

              <div className="mt-5 border border-midnight/15 bg-[#f1ece3] p-6 sm:p-8">
                <p className="flex items-start gap-3 text-xs leading-6 text-charcoal/65">
                  <ShieldCheck
                    aria-hidden="true"
                    className="mt-0.5 h-5 w-5 shrink-0 text-champagne"
                  />
                  <span>
                    <strong className="block font-sans text-[10px] uppercase tracking-[0.22em] text-midnight">
                      Regulatory status
                    </strong>
                    This is a demonstration listing. No RERA, approval or
                    regulatory registration number is claimed or displayed.
                  </span>
                </p>
              </div>
            </aside>
          </div>
        </Container>
      </section>

      <section id="experience" className="scroll-mt-36 bg-[#f1ece3] py-20 sm:py-24">
        <Container>
          <SectionHeading
            eyebrow="Interactive preview"
            title="Walk through before you visit."
            description="Procedural 3D where available, a room-by-room virtual walkthrough and a concept floor plan — all generated locally."
          />
          <div className="mt-12">
            <PropertyExperiences
              listing={listing}
              detail={detail}
              unit={unit}
              rooms={rooms}
            />
          </div>
        </Container>
      </section>

      <section id="amenities" className="scroll-mt-36 py-20 sm:py-24">
        <Container>
          <SectionHeading
            eyebrow="Amenities"
            title="Considered for everyday life."
            description="Amenities vary by development and are shown for design illustration only."
          />
          <ul className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {listing.amenities.map((amenity) => (
              <li
                key={amenity}
                className="flex items-center gap-3 border border-midnight/12 bg-white p-5"
              >
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-champagne/15 text-champagne">
                  <Check aria-hidden="true" className="h-4 w-4" />
                </span>
                <span className="text-sm text-charcoal/80">
                  {AMENITY_LABELS[amenity]}
                </span>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section id="specifications" className="scroll-mt-36 bg-[#f1ece3] py-20 sm:py-24">
        <Container>
          <SectionHeading
            eyebrow="Specifications"
            title="The details behind the design."
            description="Indicative demonstration specifications. Actual materials and approvals would require verification."
          />
          <div className="mt-12">
            <SpecificationsList detail={detail} />
          </div>
        </Container>
      </section>

      <section id="location" className="scroll-mt-36 py-20 sm:py-24">
        <Container>
          <SectionHeading
            eyebrow="Location and nearby landmarks"
            title="Connected to everyday Hyderabad."
            description="The map and travel times are illustrative sample data. A full address and landmark list remain available when map tiles or WebGL are unavailable."
          />
          <div className="mt-12 grid gap-8 lg:grid-cols-12">
            <div className="overflow-hidden border border-midnight/15 lg:col-span-7">
              <PropertyMap listings={[listing]} />
            </div>
            <div className="lg:col-span-5">
              <div className="border border-midnight/15 bg-white p-6 sm:p-7">
                <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-stone">
                  Demonstration address
                </p>
                <p className="mt-3 font-display text-2xl text-midnight">
                  {listing.location.locality}, Hyderabad
                </p>
                <p className="mt-2 text-sm leading-7 text-charcoal/65">
                  {listing.location.state} {listing.location.postalCode ?? ""}
                  <br />
                  {listing.location.country}
                </p>
                <p className="mt-3 text-xs text-charcoal/55">
                  {`Sample coordinates: ${
                    listing.location.coordinates?.lat ?? "—"
                  }, ${
                    listing.location.coordinates?.lng ?? "—"
                  }`}
                </p>
              </div>
              <div className="mt-5">
                <NearbyLandmarks detail={detail} />
              </div>
            </div>
          </div>
          <p className="mt-5 text-xs leading-6 text-charcoal/55">
            Map tiles when available: © OpenStreetMap contributors. No live
            routing, distance or traffic service is used.
          </p>
        </Container>
      </section>

      <section className="bg-midnight py-20 text-ivory sm:py-24">
        <Container>
          <SectionHeading
            tone="light"
            eyebrow="Construction and availability"
            title="A clear view of the journey."
            description="Progress, dates and possession information are illustrative sample data, not a delivery commitment."
          />
          <div className="mt-12">
            <ConstructionProgress detail={detail} />
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            <div className="border border-white/12 bg-white/[0.035] p-6">
              <p className="font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                Listing status
              </p>
              <p className="mt-3 font-display text-3xl text-ivory">
                {statusLabel}
              </p>
              <p className="mt-2 text-xs text-ivory/50">
                Demonstration availability only
              </p>
            </div>
            <div className="border border-white/12 bg-white/[0.035] p-6">
              <p className="font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                Construction status
              </p>
              <p className="mt-3 font-display text-3xl text-ivory">
                {PROJECT_STATUS_LABELS[listing.constructionStatus]}
              </p>
              <p className="mt-2 text-xs text-ivory/50">
                {listing.possessionLabel}
              </p>
            </div>
            <div className="border border-white/12 bg-white/[0.035] p-6">
              <p className="font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                Inventory relationship
              </p>
              <p className="mt-3 font-display text-3xl text-ivory">
                {project ? "Linked project" : "Independent listing"}
              </p>
              <p className="mt-2 text-xs text-ivory/50">
                {project
                  ? project.name
                  : "No live booking or inventory system"}
              </p>
            </div>
          </div>
        </Container>
      </section>

      <section id="pricing" className="scroll-mt-36 py-20 sm:py-24">
        <Container>
          <SectionHeading
            eyebrow="Payment plan"
            title="An indicative way to plan."
            description="Milestone amounts are calculated from the fictional price. They are not an invoice, offer or booking schedule."
          />
          <div className="mt-12">
            <PaymentPlanTable detail={detail} priceInr={listing.priceInr} />
          </div>
        </Container>
      </section>

      <section id="emi" className="scroll-mt-36 bg-[#f1ece3] py-20 sm:py-24">
        <Container>
          <SectionHeading
            eyebrow="EMI calculator"
            title="Estimate your monthly commitment."
            description="Adjust the down payment, interest rate and tenure to see a local, instant estimate."
          />
          <div className="mt-12">
            <EmiCalculator priceInr={listing.priceInr} listingId={listing.id} />
          </div>
        </Container>
      </section>

      <section id="brochure" className="scroll-mt-36 py-20 sm:py-24">
        <Container>
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <SectionHeading
                eyebrow="Brochure and master plan"
                title="Take the details with you."
                description="Download a locally generated PDF brochure and open the original schematic master plan. No email gate or third-party request."
              />
              <div className="mt-8 space-y-4">
                <BrochureDownload detail={detail} propertyName={listing.title} />
                <a
                  href={detail.brochureFile}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-charcoal/65 transition-colors hover:text-midnight"
                >
                  <ExternalLink aria-hidden="true" className="h-4 w-4" />
                  Preview PDF in a new tab
                </a>
              </div>
              <p className="mt-6 flex items-start gap-2 text-xs leading-6 text-charcoal/55">
                <Download aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                The PDF is a generated demonstration document. It contains no
                fake regulatory registration number and no real contact details.
              </p>
            </div>
            <div className="lg:col-span-7">
              <MasterPlan detail={detail} propertyName={listing.title} />
            </div>
          </div>
        </Container>
      </section>

      <section className="bg-[#f1ece3] py-20 sm:py-24">
        <Container>
          <SectionHeading
            eyebrow="Similar properties"
            title="Continue your shortlist."
            description="Other fictional residences selected by category or locality from the same 15-property collection."
          />
          <div className="mt-12 grid gap-7 md:grid-cols-2 xl:grid-cols-3">
            {similar.map((similarListing) => (
              <PropertyCard
                key={similarListing.id}
                listing={similarListing}
                detailsHref={`/properties/${similarListing.slug}`}
              />
            ))}
          </div>
          <RecentlyViewedSection
            listings={demoListings}
            currentListingId={listing.id}
          />
          <div className="mt-14 flex flex-col gap-4 border-t border-midnight/15 pt-8 sm:flex-row">
            <Button asChild variant="dark" size="lg">
              <Link href="/properties">
                <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                Back to all properties
              </Link>
            </Button>
            {project ? (
              <Button asChild variant="outline" size="lg" className="border-midnight/25 text-midnight hover:border-champagne">
                <Link href={`/projects/${project.slug}`}>
                  View {project.name}
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </Button>
            ) : null}
          </div>
        </Container>
      </section>
    </main>
  );
}
