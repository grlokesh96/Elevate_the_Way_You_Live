import { Mail, MapPin, Phone } from "lucide-react";

import { Reveal } from "@/components/animations/reveal";
import { Container, SectionHeading } from "@/components/layout/container";
import { EnquiryForm, NewsletterForm } from "@/components/forms/enquiry-form";
import { SITE } from "@/constants/site";

export function ContactSection() {
  return (
    <section id="contact" className="scroll-mt-20 bg-ivory py-24 sm:py-32">
      <Container>
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <Reveal>
              <SectionHeading
                eyebrow="Contact and visits"
                title="Begin with a conversation."
                description="Ask about a fictional residence or save a demonstration site-visit request. Your response stays in this browser and produces a local-save receipt only."
              />
              <div className="mt-10 space-y-6">
                <div className="flex items-start gap-4">
                  <MapPin aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-champagne" />
                  <div>
                    <p className="font-display text-2xl text-midnight">
                      Hyderabad demonstration studio
                    </p>
                    <p className="mt-2 text-sm leading-7 text-charcoal/65">
                      Gachibowli, Hyderabad
                      <br />
                      Telangana 500032, India
                    </p>
                    <p className="mt-2 text-[10px] uppercase tracking-[0.2em] text-stone">
                      Fictional address · Not a real sales office
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <Mail aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-champagne" />
                  <div>
                    <p className="text-sm text-charcoal/75">{SITE.email}</p>
                    <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-stone">
                      Not monitored · Use the local form instead
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <Phone aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-champagne" />
                  <div>
                    <p className="text-sm text-charcoal/75">{SITE.phone}</p>
                    <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-stone">
                      Demonstration number · No calls are connected
                    </p>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>

          <div className="lg:col-span-7">
            <Reveal delay={0.08}>
              <div className="border border-midnight/15 bg-white p-6 sm:p-9">
                <EnquiryForm />
              </div>
            </Reveal>
          </div>
        </div>

        <Reveal className="mt-16" delay={0.1}>
          <div className="grid gap-10 bg-midnight p-8 text-ivory sm:p-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.3em] text-champagne">
                The Elevora journal
              </p>
              <h2 className="mt-4 font-display text-4xl sm:text-5xl">
                Notes on considered living.
              </h2>
              <p className="mt-5 max-w-md text-sm leading-7 text-ivory/60">
                Save a fictional newsletter subscription locally. No emails are
                sent, no mailing list exists and your details never leave this
                browser.
              </p>
            </div>
            <div className="lg:col-span-6 lg:col-start-7 [&_label]:text-ivory/70">
              <NewsletterForm />
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

export default ContactSection;