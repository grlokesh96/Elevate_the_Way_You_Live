"use client";

import Link from "next/link";
import { CalendarDays, ArrowRight } from "lucide-react";

import {
  DashboardSection,
  DashboardSkeleton,
  EmptyState,
} from "@/components/dashboard/dashboard-primitives";
import { Button } from "@/components/ui/button";
import { useAccountData } from "@/hooks/use-account-data";
import { formatReceiptDate } from "@/lib/local-receipts";

export function DashboardBookings() {
  const { data, loading, error } = useAccountData();

  if (loading) return <DashboardSkeleton label="Loading scheduled visits" />;
  if (error) {
    return (
      <div role="alert" className="border border-[#9b4d45]/30 bg-[#9b4d45]/10 px-6 py-5 text-sm text-[#7c3b34]">
        {error}
      </div>
    );
  }
  if (!data) return null;

  return (
    <div className="space-y-8">
      <div>
        <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-stone">
          Scheduled visits
        </p>
        <h1 className="mt-3 font-display text-4xl text-midnight sm:text-5xl">
          Your property visits.
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-charcoal/65">
          Visit requests and confirmed appointments for this profile will appear
          here. Live scheduling is intentionally not connected in Phase 08.
        </p>
      </div>

      <DashboardSection
        eyebrow="Bookings"
        title="Upcoming and past visits"
        description="This is a real empty state, not placeholder booking data."
      >
        {data.bookings.length === 0 ? (
          <EmptyState
            icon={<CalendarDays aria-hidden="true" className="h-6 w-6" />}
            title="No scheduled visits yet"
            description="Live booking opens in Phase 09. Until then, property visit forms save a local request or an enquiry to your account — no appointment is confirmed."
            action={
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button asChild variant="dark">
                  <Link href="/properties">
                    Browse properties
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/dashboard/enquiries">View enquiries</Link>
                </Button>
              </div>
            }
          />
        ) : (
          <ul className="space-y-4">
            {data.bookings.map((booking) => (
              <li
                key={booking.id}
                className="flex flex-col gap-3 border-b border-midnight/10 pb-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-display text-2xl text-midnight">
                    {booking.propertyTitle}
                  </p>
                  <p className="mt-1 text-xs text-charcoal/60">
                    Preferred date {booking.preferredDate} · Requested{" "}
                    {formatReceiptDate(booking.createdAt)}
                  </p>
                </div>
                <span className="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">
                  {booking.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </DashboardSection>
    </div>
  );
}

export default DashboardBookings;