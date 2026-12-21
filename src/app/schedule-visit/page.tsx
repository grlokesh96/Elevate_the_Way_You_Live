import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CalendarCheck2, MapPin, Monitor } from "lucide-react";

import { BookingForm } from "@/components/booking/booking-form";
import { Container, SectionHeading } from "@/components/layout/container";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Schedule a Visit",
  description:
    "Book a physical or virtual demonstration property visit with available Asia/Kolkata time slots. Local demo bookings stay on this device.",
  alternates: { canonical: "/schedule-visit" },
};

export default async function ScheduleVisitPage({
  searchParams,
}: {
  searchParams: Promise<{ property?: string; type?: string }>;
}) {
  const params = await searchParams;

  return (
    <main id="main-content">
      <section className="bg-midnight pb-16 pt-36 text-ivory sm:pb-20 sm:pt-44">
        <Container>
          <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.34em] text-champagne">
            Elevora · Schedule a visit
          </p>
          <h1 className="mt-7 max-w-5xl font-display text-[clamp(3.4rem,8vw,7rem)] leading-[0.96] [text-wrap:balance]">
            A time to see, a place to belong.
          </h1>
          <p className="mt-8 max-w-2xl text-base leading-8 text-ivory/65 sm:text-lg">
            Choose a fictional residence, a future date and an available time
            slot in Asia/Kolkata. Capacity is enforced for every slot.
          </p>
          <div className="mt-10">
            <Button asChild variant="outline" size="lg">
              <Link href="/properties">
                <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                Back to properties
              </Link>
            </Button>
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <SectionHeading
                eyebrow="Book your appointment"
                title="Tell us when works for you."
                description="All details are validated before booking. Duplicate active bookings for the same property, date and slot are rejected."
              />
              <div className="mt-10 border border-midnight/15 bg-white p-6 sm:p-9">
                <BookingForm
                  initialPropertyId={params.property ?? ""}
                  initialVisitType={
                    params.type === "virtual" ? "virtual" : "physical"
                  }
                />
              </div>
            </div>

            <aside className="space-y-6 lg:col-span-5">
              <div className="border border-midnight/15 bg-white p-6 sm:p-8">
                <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-stone">
                  What to expect
                </p>
                <ul className="mt-6 space-y-5">
                  <li className="flex items-start gap-4">
                    <MapPin aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-champagne" />
                    <div>
                      <p className="font-display text-2xl text-midnight">
                        Physical site visit
                      </p>
                      <p className="mt-2 text-sm leading-7 text-charcoal/65">
                        A demonstration walkthrough of the selected fictional
                        property. No real site access is arranged.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-4">
                    <Monitor aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-champagne" />
                    <div>
                      <p className="font-display text-2xl text-midnight">
                        Virtual appointment
                      </p>
                      <p className="mt-2 text-sm leading-7 text-charcoal/65">
                        A locally saved request for a virtual meeting. No video
                        link or calendar invitation is sent.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-4">
                    <CalendarCheck2 aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-champagne" />
                    <div>
                      <p className="font-display text-2xl text-midnight">
                        Booking and rescheduling
                      </p>
                      <p className="mt-2 text-sm leading-7 text-charcoal/65">
                        Manage requests from your dashboard. Rescheduling and
                        cancellation are available without contacting anyone.
                      </p>
                    </div>
                  </li>
                </ul>
              </div>
              <div className="border border-champagne/40 bg-champagne/10 p-6 sm:p-8">
                <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-charcoal">
                  Demonstration only
                </p>
                <p className="mt-4 text-sm leading-7 text-charcoal/70">
                  Local demo bookings remain on this device. Supabase bookings
                  are saved to your account, but this demo never sends emails,
                  SMS, WhatsApp messages or notifications to real people.
                </p>
              </div>
            </aside>
          </div>
        </Container>
      </section>
    </main>
  );
}
