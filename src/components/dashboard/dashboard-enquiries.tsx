"use client";

import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";

import {
  DashboardSection,
  DashboardSkeleton,
  EmptyState,
} from "@/components/dashboard/dashboard-primitives";
import { Button } from "@/components/ui/button";
import { useAccountData } from "@/hooks/use-account-data";
import { formatReceiptDate } from "@/lib/local-receipts";

const STATUS_LABELS: Record<string, string> = {
  local: "Local only",
  new: "New",
  "in-progress": "In progress",
  closed: "Closed",
};

export function DashboardEnquiries() {
  const { data, loading, error } = useAccountData();

  if (loading) return <DashboardSkeleton label="Loading enquiries" />;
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
          Enquiries
        </p>
        <h1 className="mt-3 font-display text-4xl text-midnight sm:text-5xl">
          Your conversations.
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-charcoal/65">
          Property and visit enquiries saved to this profile. Local demo
          enquiries are marked as local only; no message is sent to a real
          agent.
        </p>
      </div>

      <DashboardSection
        eyebrow="Enquiry history"
        title="Saved requests"
        description="Every enquiry remains isolated to this profile."
        action={
          <Button asChild variant="dark" size="sm">
            <Link href="/properties">
              New property enquiry
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </Button>
        }
      >
        {data.enquiries.length === 0 ? (
          <EmptyState
            icon={<Mail aria-hidden="true" className="h-6 w-6" />}
            title="No enquiries yet"
            description="Ask about a fictional residence or save a demonstration site-visit request. It will appear here and on your dashboard."
            action={
              <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild variant="dark">
                <Link href="/contact">Open local enquiry form</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/schedule-visit">Schedule a visit</Link>
              </Button>
            </div>
            }
          />
        ) : (
          <ul className="space-y-4">
            {data.enquiries.map((enquiry) => (
              <li
                key={enquiry.id}
                className="border-b border-midnight/10 pb-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-display text-2xl text-midnight">
                      {enquiry.summary}
                    </p>
                    <p className="mt-2 text-xs text-charcoal/60">
                      {enquiry.name} · {enquiry.email}
                    </p>
                    <p className="mt-1 text-xs text-stone">
                      {enquiry.reference} · {formatReceiptDate(enquiry.createdAt)}
                    </p>
                  </div>
                  <span className="border border-midnight/15 px-3 py-1.5 font-sans text-[9px] font-semibold uppercase tracking-[0.18em] text-charcoal/70">
                    {STATUS_LABELS[enquiry.status] ?? enquiry.status}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </DashboardSection>
    </div>
  );
}

export default DashboardEnquiries;