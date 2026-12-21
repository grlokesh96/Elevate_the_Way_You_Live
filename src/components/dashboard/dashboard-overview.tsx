"use client";

import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Calculator,
  Columns3,
  Heart,
  Mail,
  Sparkles,
  Trash2,
} from "lucide-react";

import {
  DashboardSection,
  DashboardSkeleton,
  EmptyState,
  StatCard,
} from "@/components/dashboard/dashboard-primitives";
import { PropertyCard } from "@/components/properties/property-card";
import { Button } from "@/components/ui/button";
import {
  FLOORING_OPTIONS,
  FURNITURE_STYLES,
  LIGHTING_MODES,
  WALL_COLORS,
} from "@/constants/virtual-tour";
import { getListingById } from "@/data";
import { useAccountData } from "@/hooks/use-account-data";
import { formatInr } from "@/lib/utils";
import { formatReceiptDate } from "@/lib/local-receipts";
import type {
  AccountEmiCalculation,
  AccountInteriorConfiguration,
} from "@/types/auth";

function getPropertyTitle(id: string) {
  return getListingById(id)?.title ?? id;
}

function InteriorConfigurationCard({
  configuration,
}: {
  configuration: AccountInteriorConfiguration;
}) {
  return (
    <article className="border border-midnight/12 bg-white p-5">
      <p className="font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
        {configuration.propertyKey} · {configuration.layoutId}
      </p>
      <h3 className="mt-2 font-display text-2xl text-midnight">
        {getPropertyTitle(configuration.propertyKey)}
      </h3>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <div>
          <dt className="text-stone">Walls</dt>
          <dd className="mt-1 text-charcoal/75">
            {WALL_COLORS[configuration.wallColor as keyof typeof WALL_COLORS]
              ?.label ?? configuration.wallColor}
          </dd>
        </div>
        <div>
          <dt className="text-stone">Flooring</dt>
          <dd className="mt-1 text-charcoal/75">
            {FLOORING_OPTIONS[configuration.flooring as keyof typeof FLOORING_OPTIONS]
              ?.label ?? configuration.flooring}
          </dd>
        </div>
        <div>
          <dt className="text-stone">Furniture</dt>
          <dd className="mt-1 text-charcoal/75">
            {FURNITURE_STYLES[
              configuration.furnitureStyle as keyof typeof FURNITURE_STYLES
            ]?.label ?? configuration.furnitureStyle}
          </dd>
        </div>
        <div>
          <dt className="text-stone">Lighting</dt>
          <dd className="mt-1 text-charcoal/75">
            {LIGHTING_MODES[configuration.lighting as keyof typeof LIGHTING_MODES]
              ?.label ?? configuration.lighting}
          </dd>
        </div>
      </dl>
      <p className="mt-4 text-[10px] uppercase tracking-[0.18em] text-stone">
        Saved {formatReceiptDate(configuration.savedAt)}
      </p>
      <Button asChild variant="dark" size="sm" className="mt-5 w-full">
        <Link
          href={`/virtual-tour?unit=${encodeURIComponent(configuration.propertyKey)}&layout=${encodeURIComponent(configuration.layoutId)}`}
        >
          Open in tour
          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      </Button>
    </article>
  );
}

function EmiCalculationCard({
  calculation,
  onDelete,
}: {
  calculation: AccountEmiCalculation;
  onDelete: (id: string) => void;
}) {
  return (
    <article className="border border-midnight/12 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
            {calculation.propertyKey ?? "Custom price"} · {calculation.tenureYears} years
          </p>
          <h3 className="mt-2 font-display text-2xl text-midnight">
            {formatInr(calculation.monthlyEmi)} / month
          </h3>
        </div>
        <button
          type="button"
          onClick={() => onDelete(calculation.id)}
          aria-label="Delete saved EMI calculation"
          className="inline-flex h-9 w-9 items-center justify-center border border-midnight/15 text-stone transition-colors hover:border-champagne hover:text-midnight"
        >
          <Trash2 aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <div>
          <dt className="text-stone">Loan amount</dt>
          <dd className="mt-1 text-charcoal/75">
            {formatInr(calculation.loanAmount)}
          </dd>
        </div>
        <div>
          <dt className="text-stone">Interest rate</dt>
          <dd className="mt-1 text-charcoal/75">{calculation.annualRate}% p.a.</dd>
        </div>
        <div>
          <dt className="text-stone">Total interest</dt>
          <dd className="mt-1 text-charcoal/75">
            {formatInr(calculation.totalInterest)}
          </dd>
        </div>
        <div>
          <dt className="text-stone">Total payment</dt>
          <dd className="mt-1 text-charcoal/75">
            {formatInr(calculation.totalPayment)}
          </dd>
        </div>
      </dl>
      <p className="mt-4 text-[10px] uppercase tracking-[0.18em] text-stone">
        Saved {formatReceiptDate(calculation.savedAt)}
      </p>
      <Button asChild variant="outline" size="sm" className="mt-5 w-full border-midnight/25 text-midnight hover:border-champagne">
        <Link href={`/emi-calculator${calculation.propertyKey ? `?property=${encodeURIComponent(calculation.propertyKey)}` : ""}`}>
          Recalculate
        </Link>
      </Button>
    </article>
  );
}

export function DashboardOverview() {
  const { data, loading, error, deleteEmiCalculation } = useAccountData();

  if (loading) return <DashboardSkeleton label="Loading your dashboard" />;
  if (error) {
    return (
      <div
        role="alert"
        className="border border-[#9b4d45]/30 bg-[#9b4d45]/10 px-6 py-5 text-sm text-[#7c3b34]"
      >
        {error}
      </div>
    );
  }
  if (!data) return null;

  const savedListings = data.wishlistIds
    .map((id) => getListingById(id))
    .filter((listing) => listing !== undefined);
  const recentListings = data.recentlyViewedIds
    .map((id) => getListingById(id))
    .filter((listing) => listing !== undefined)
    .slice(0, 4);
  const comparedListings = data.compareIds
    .map((id) => getListingById(id))
    .filter((listing) => listing !== undefined);

  return (
    <div className="space-y-8">
      <div className="border border-midnight/12 bg-midnight px-7 py-8 text-ivory sm:px-10 sm:py-10">
        <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.3em] text-champagne">
          Your Elevora dashboard
        </p>
        <h1 className="mt-4 font-display text-4xl sm:text-5xl">
          Welcome back, {data.profile.fullName.split(" ")[0]}.
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-ivory/60">
          {data.profile.isDemo
            ? "This is a local demo profile. Saved properties, comparisons, interior configurations and EMI estimates are isolated to this profile in your browser."
            : "Your saved properties, comparisons and estimates are protected by Supabase Row Level Security."}
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Saved properties"
          value={data.wishlistIds.length}
          detail="Residences in your shortlist"
          href="/wishlist"
        />
        <StatCard
          label="Comparisons"
          value={data.compareIds.length}
          detail="Properties selected to compare"
          href="/compare"
        />
        <StatCard
          label="Enquiries"
          value={data.enquiries.length}
          detail="Local or account enquiries"
          href="/dashboard/enquiries"
        />
        <StatCard
          label="Scheduled visits"
          value={data.bookings.length}
          detail="Physical and virtual visit requests"
          href="/dashboard/bookings"
        />
      </div>

      <DashboardSection
        eyebrow="Saved properties"
        title="Your shortlist."
        description="Properties saved to this profile. Add more from the catalogue or property pages."
        action={
          <Button asChild variant="dark" size="sm">
            <Link href="/wishlist">
              View all
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </Button>
        }
      >
        {savedListings.length === 0 ? (
          <EmptyState
            icon={<Heart aria-hidden="true" className="h-6 w-6" />}
            title="No saved properties yet"
            description="Use the wishlist button on any listing to build a personal collection."
            action={
              <Button asChild variant="dark">
                <Link href="/properties">Explore properties</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {savedListings.slice(0, 3).map((listing) => (
              <PropertyCard
                key={listing.id}
                listing={listing}
                detailsHref={`/properties/${listing.slug}`}
              />
            ))}
          </div>
        )}
      </DashboardSection>

      <div className="grid gap-8 xl:grid-cols-2">
        <DashboardSection
          eyebrow="Recently viewed"
          title="Pick up where you left off."
        >
          {recentListings.length === 0 ? (
            <EmptyState
              icon={<ArrowRight aria-hidden="true" className="h-6 w-6" />}
              title="No recent views"
              description="Open a property detail page and it will appear here."
            />
          ) : (
            <ul className="space-y-3">
              {recentListings.map((listing) => (
                <li key={listing.id} className="border-b border-midnight/10 pb-3">
                  <Link
                    href={`/properties/${listing.slug}`}
                    className="flex items-center justify-between gap-4 group"
                  >
                    <span>
                      <span className="block font-display text-2xl text-midnight group-hover:text-champagne">
                        {listing.title}
                      </span>
                      <span className="mt-1 block text-xs text-charcoal/60">
                        {listing.location.locality} · {formatInr(listing.priceInr)}
                      </span>
                    </span>
                    <ArrowRight
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-champagne"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </DashboardSection>

        <DashboardSection
          eyebrow="Property comparison"
          title="Side by side."
          action={
            <Button asChild variant="dark" size="sm">
              <Link href="/compare">Open comparison</Link>
            </Button>
          }
        >
          {comparedListings.length === 0 ? (
            <EmptyState
              icon={<Columns3 aria-hidden="true" className="h-6 w-6" />}
              title="Nothing to compare yet"
              description="Add up to four properties from any card or detail page."
              action={
                <Button asChild variant="dark">
                  <Link href="/properties">Choose properties</Link>
                </Button>
              }
            />
          ) : (
            <ul className="space-y-3">
              {comparedListings.map((listing) => (
                <li
                  key={listing.id}
                  className="flex items-center justify-between gap-4 border-b border-midnight/10 pb-3"
                >
                  <span>
                    <span className="block font-display text-2xl text-midnight">
                      {listing.title}
                    </span>
                    <span className="mt-1 block text-xs text-charcoal/60">
                      {listing.location.locality} · {formatInr(listing.priceInr)}
                    </span>
                  </span>
                  <Link
                    href={`/properties/${listing.slug}`}
                    className="font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-stone underline underline-offset-4 hover:text-midnight"
                  >
                    View
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </DashboardSection>
      </div>

      <DashboardSection
        eyebrow="Interior configurations"
        title="Your saved atmospheres."
        description="Interior customizations saved to this profile from the procedural tour."
        action={
          <Button asChild variant="dark" size="sm">
            <Link href="/virtual-tour">
              Open virtual tour
              <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </Button>
        }
      >
        {data.interiorConfigurations.length === 0 ? (
          <EmptyState
            icon={<Sparkles aria-hidden="true" className="h-6 w-6" />}
            title="No saved configurations"
            description="Customize walls, flooring, furniture and lighting, then save the configuration to your account."
            action={
              <Button asChild variant="dark">
                <Link href="/virtual-tour">Start customizing</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {data.interiorConfigurations.map((configuration) => (
              <InteriorConfigurationCard
                key={configuration.id}
                configuration={configuration}
              />
            ))}
          </div>
        )}
      </DashboardSection>

      <DashboardSection
        eyebrow="EMI estimates"
        title="Your saved calculations."
        action={
          <Button asChild variant="dark" size="sm">
            <Link href="/emi-calculator">
              <Calculator aria-hidden="true" className="h-3.5 w-3.5" />
              New calculation
            </Link>
          </Button>
        }
      >
        {data.emiCalculations.length === 0 ? (
          <EmptyState
            icon={<Calculator aria-hidden="true" className="h-6 w-6" />}
            title="No saved calculations"
            description="Use the EMI calculator and choose Save calculation to keep an estimate here."
            action={
              <Button asChild variant="dark">
                <Link href="/emi-calculator">Open EMI calculator</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {data.emiCalculations.map((calculation) => (
              <EmiCalculationCard
                key={calculation.id}
                calculation={calculation}
                onDelete={(id) => void deleteEmiCalculation(id)}
              />
            ))}
          </div>
        )}
      </DashboardSection>

      <div className="grid gap-8 xl:grid-cols-2">
        <DashboardSection
          eyebrow="Enquiries"
          title="Your conversations."
          action={
            <Button asChild variant="dark" size="sm">
              <Link href="/dashboard/enquiries">View all</Link>
            </Button>
          }
        >
          {data.enquiries.length === 0 ? (
            <EmptyState
              icon={<Mail aria-hidden="true" className="h-6 w-6" />}
              title="No enquiries yet"
              description="Property and visit enquiries saved to this profile will appear here."
            />
          ) : (
            <ul className="space-y-3">
              {data.enquiries.slice(0, 3).map((enquiry) => (
                <li
                  key={enquiry.id}
                  className="border-b border-midnight/10 pb-3"
                >
                  <p className="font-display text-2xl text-midnight">
                    {enquiry.summary}
                  </p>
                  <p className="mt-1 text-xs text-charcoal/60">
                    {enquiry.reference} · {formatReceiptDate(enquiry.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </DashboardSection>

        <DashboardSection
          eyebrow="Scheduled visits"
          title="Your visits."
          action={
            <Button asChild variant="dark" size="sm">
              <Link href="/dashboard/bookings">View all</Link>
            </Button>
          }
        >
          <EmptyState
            icon={<CalendarDays aria-hidden="true" className="h-6 w-6" />}
            title="No scheduled visits"
            description="Live visit booking opens in Phase 09. Until then, you can save local visit requests from property pages, but no appointment is confirmed."
            action={
              <Button asChild variant="dark">
                <Link href="/properties">Browse properties</Link>
              </Button>
            }
          />
        </DashboardSection>
      </div>
    </div>
  );
}

export default DashboardOverview;