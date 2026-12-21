import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Mail, MapPin, Phone } from "lucide-react";

import { ContactSection } from "@/components/home/contact-section";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import { SITE } from "@/constants/site";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact Elevora through local-only demonstration enquiries, newsletter subscriptions and visit requests. No real messages are sent.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <main id="main-content">
      <section className="bg-midnight pb-16 pt-36 text-ivory sm:pb-20 sm:pt-44">
        <Container>
          <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.34em] text-champagne">
            Elevora · Contact
          </p>
          <h1 className="mt-7 max-w-5xl font-display text-[clamp(3.4rem,8vw,7rem)] leading-[0.96] [text-wrap:balance]">
            A conversation, at your pace.
          </h1>
          <p className="mt-8 max-w-2xl text-base leading-8 text-ivory/65 sm:text-lg">
            Ask about a fictional residence, save a local newsletter
            subscription, or book a demonstration visit. Every entry point
            below is connected to a working local experience.
          </p>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/schedule-visit">
                <CalendarDays aria-hidden="true" className="h-4 w-4" />
                Schedule a visit
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/properties">Browse properties</Link>
            </Button>
          </div>
        </Container>
      </section>

      <section className="bg-ivory py-16 sm:py-20">
        <Container>
          <div className="grid gap-5 md:grid-cols-3">
            <div className="border border-midnight/12 bg-white p-6 sm:p-8">
              <MapPin aria-hidden="true" className="h-6 w-6 text-champagne" />
              <h2 className="mt-5 font-display text-2xl text-midnight">
                Hyderabad demonstration studio
              </h2>
              <p className="mt-3 text-sm leading-7 text-charcoal/65">
                Gachibowli, Hyderabad
                <br />
                Telangana 500032, India
              </p>
              <p className="mt-3 text-[10px] uppercase tracking-[0.18em] text-stone">
                Fictional address · Not a real office
              </p>
            </div>
            <div className="border border-midnight/12 bg-white p-6 sm:p-8">
              <Mail aria-hidden="true" className="h-6 w-6 text-champagne" />
              <h2 className="mt-5 font-display text-2xl text-midnight">
                Email
              </h2>
              <p className="mt-3 text-sm leading-7 text-charcoal/65">
                {SITE.email}
              </p>
              <p className="mt-3 text-[10px] uppercase tracking-[0.18em] text-stone">
                Not monitored · Use the local form
              </p>
            </div>
            <div className="border border-midnight/12 bg-white p-6 sm:p-8">
              <Phone aria-hidden="true" className="h-6 w-6 text-champagne" />
              <h2 className="mt-5 font-display text-2xl text-midnight">
                Phone
              </h2>
              <p className="mt-3 text-sm leading-7 text-charcoal/65">
                {SITE.phone}
              </p>
              <p className="mt-3 text-[10px] uppercase tracking-[0.18em] text-stone">
                Demonstration number · Not connected
              </p>
            </div>
          </div>
        </Container>
      </section>

      <ContactSection />
    </main>
  );
}
