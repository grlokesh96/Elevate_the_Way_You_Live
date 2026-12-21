"use client";

import { CalendarDays, Mail, Phone, UserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { EnquiryForm } from "@/components/forms/enquiry-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { DemonstrationAgent, Listing } from "@/types";

function ListingDialog({
  listing,
  mode,
  triggerLabel,
  triggerVariant = "default",
  agent,
}: {
  listing: Listing;
  mode: "visit" | "enquiry";
  triggerLabel: string;
  triggerVariant?: "default" | "outline" | "dark";
  agent?: DemonstrationAgent;
}) {
  const [open, setOpen] = useState(false);
  const contextLabel = `${listing.title} · ${listing.location.locality} · ${listing.id}`;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        variant={triggerVariant}
        onClick={() => setOpen(true)}
        className="w-full"
      >
        {mode === "visit" ? (
          <CalendarDays aria-hidden="true" className="h-4 w-4" />
        ) : (
          <UserRound aria-hidden="true" className="h-4 w-4" />
        )}
        {triggerLabel}
      </Button>
      <DialogContent>
        <div className="bg-midnight px-6 py-7 text-ivory sm:px-9">
          <DialogHeader>
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-champagne">
              {mode === "visit"
                ? "Schedule a demonstration visit"
                : "Contact a fictional agent"}
            </p>
            <DialogTitle className="mt-3 font-display text-4xl">
              {mode === "visit" ? "Plan your visit" : agent?.name ?? "Elevora agent"}
            </DialogTitle>
            <DialogDescription className="mt-2 text-sm text-ivory/60">
              {listing.title} · {listing.location.locality}
            </DialogDescription>
          </DialogHeader>
        </div>

        {agent ? (
          <div className="border-b border-midnight/12 bg-midnight/5 px-6 py-6 sm:px-9">
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-stone">
              Fictional demonstration contact — not a real person
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <p className="flex items-center gap-3 text-sm text-charcoal/75">
                <UserRound aria-hidden="true" className="h-4 w-4 text-champagne" />
                {agent.name} · {agent.role}
              </p>
              <p className="flex items-center gap-3 text-sm text-charcoal/75">
                <Phone aria-hidden="true" className="h-4 w-4 text-champagne" />
                {agent.phone} · Not connected
              </p>
              <p className="flex items-center gap-3 text-sm text-charcoal/75">
                <Mail aria-hidden="true" className="h-4 w-4 text-champagne" />
                {agent.email} · Not monitored
              </p>
              <p className="text-sm text-charcoal/75">
                Languages: {agent.languages.join(", ")}
              </p>
            </div>
          </div>
        ) : null}

        <div className="p-6 sm:p-9">
          <p className="mb-6 text-xs leading-6 text-charcoal/60">
            This form saves a receipt in this browser only. It does not call,
            message or notify {agent ? agent.name : "an agent"}, and no
            appointment is confirmed.
          </p>
          <EnquiryForm
            initialMode={mode}
            initialListingId={listing.id}
            initialMessage={
              mode === "visit"
                ? `I would like to schedule a demonstration visit for ${contextLabel}.`
                : `I would like a local demonstration enquiry about ${contextLabel}.`
            }
            contextOption={{ value: listing.id, label: contextLabel }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ScheduleVisitButton({ listing }: { listing: Listing }) {
  return (
    <Button asChild variant="dark" className="w-full">
      <Link href={`/schedule-visit?property=${encodeURIComponent(listing.id)}`}>
        <CalendarDays aria-hidden="true" className="h-4 w-4" />
        Schedule a visit
      </Link>
    </Button>
  );
}

export function ContactAgentButton({
  listing,
  agent,
}: {
  listing: Listing;
  agent: DemonstrationAgent;
}) {
  return (
    <ListingDialog
      listing={listing}
      mode="enquiry"
      triggerLabel="Contact agent"
      triggerVariant="outline"
      agent={agent}
    />
  );
}

export function WhatsAppEnquiryButton({ listing }: { listing: Listing }) {
  const message = encodeURIComponent(
    `Elevora demonstration: I am interested in ${listing.title} (${listing.id}) in ${listing.location.locality}, Hyderabad. This is a fictional listing; no real enquiry is being made.`,
  );

  return (
    <Button asChild variant="outline" className="w-full">
      <a
        href={`https://wa.me/?text=${message}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share this fictional property on WhatsApp"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="currentColor"
        >
          <path d="M20.5 3.5A11.8 11.8 0 0 0 12.1 0C5.5 0 .2 5.3.2 11.9c0 2.1.5 4.1 1.6 5.9L0 24l6.4-1.7a11.8 11.8 0 0 0 5.7 1.5c6.6 0 11.9-5.3 11.9-11.9 0-3.2-1.2-6.2-3.5-8.4Zm-8.4 18.3c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.8 1 1-3.7-.2-.4a9.8 9.8 0 0 1-1.5-5.2c0-5.5 4.4-9.9 9.9-9.9a9.8 9.8 0 0 1 9.9 9.9c0 5.5-4.4 9.9-9.9 9.9Zm5.4-7.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.2l-1 1.2c-.2.2-.4.2-.7.1-1.8-.9-3-1.6-4.2-3.7-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.6l-.9-2.1c-.2-.5-.5-.4-.7-.4h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5 1.9.8 2.6.9 3.5.7.6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4-.1-.2-.3-.3-.6-.4Z" />
        </svg>
        WhatsApp share
      </a>
    </Button>
  );
}