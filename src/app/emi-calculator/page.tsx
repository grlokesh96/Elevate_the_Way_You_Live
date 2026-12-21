import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { EmiCalculatorPanel } from "@/components/emi/emi-calculator-panel";
import { Container, SectionHeading } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import { getListingById } from "@/data";

export const metadata: Metadata = {
  title: "EMI Calculator",
  description:
    "Estimate home-loan EMIs with the standard reducing-balance formula, amortization schedules and yearly repayment breakdowns. Illustrative only.",
  alternates: {
    canonical: "/emi-calculator",
  },
};

export default async function EmiCalculatorPage({
  searchParams,
}: {
  searchParams: Promise<{ property?: string }>;
}) {
  const params = await searchParams;
  const property = params.property
    ? getListingById(params.property)
    : undefined;

  return (
    <main id="main-content">
      <section className="bg-midnight pb-16 pt-36 text-ivory sm:pb-20 sm:pt-44">
        <Container>
          <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.34em] text-champagne">
            Elevora · Home loan estimates
          </p>
          <h1 className="mt-7 max-w-5xl font-display text-[clamp(3.2rem,7vw,6.5rem)] leading-[0.96] [text-wrap:balance]">
            Understand the numbers.
          </h1>
          <p className="mt-8 max-w-2xl text-base leading-8 text-ivory/65 sm:text-lg">
            Calculate monthly EMI, interest, total payment and a complete
            reducing-balance amortization schedule. All figures are estimates
            for demonstration only.
          </p>
          <div className="mt-10">
            <Button asChild variant="outline" size="lg">
              <Link href="/properties">
                <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                Choose a property
              </Link>
            </Button>
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="EMI and amortization"
            title="From price to monthly plan."
            description="Start from a selected property or enter a custom price. Calculations use unrounded values and standard Indian currency formatting."
          />
          <div className="mt-12">
            <EmiCalculatorPanel
              key={property?.id ?? "custom"}
              initialListingId={property?.id ?? null}
            />
          </div>
          <p className="mt-6 text-xs leading-6 text-charcoal/55">
            Elevora is not a lender or financial adviser. No loan eligibility,
            interest rate, sanction or repayment outcome is promised. Consult a
            qualified lender or adviser before making a decision.
          </p>
        </Container>
      </section>
    </main>
  );
}
