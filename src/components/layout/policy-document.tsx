import { Container } from "@/components/layout/container";

export interface PolicySection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

interface PolicyDocumentProps {
  title: string;
  summary: string;
  lastUpdated: string;
  sections: PolicySection[];
  contactEmail: string;
}

export function PolicyDocument({
  title,
  summary,
  lastUpdated,
  sections,
  contactEmail,
}: PolicyDocumentProps) {
  return (
    <>
      <section className="bg-midnight pb-16 pt-36 text-ivory sm:pb-20 sm:pt-44">
        <Container>
          <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.32em] text-champagne">
            Elevora · Legal
          </p>
          <h1 className="mt-6 max-w-4xl font-display text-5xl leading-[1.02] [text-wrap:balance] sm:text-6xl lg:text-7xl">
            {title}
          </h1>
          <p className="mt-7 max-w-2xl text-base leading-8 text-ivory/65 sm:text-lg">
            {summary}
          </p>
        </Container>
      </section>

      <Container className="py-14 sm:py-20">
        <div className="max-w-3xl">
          <div
            role="note"
            aria-label="Draft document notice"
            className="border border-champagne/50 bg-champagne/10 px-6 py-5"
          >
            <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.28em] text-charcoal">
              Draft · For demonstration only
            </p>
            <p className="mt-3 text-sm leading-7 text-charcoal/75">
              This document is an unfinished draft prepared for the Elevora
              demonstration website. It is not legal advice, has not been
              reviewed by a lawyer, and must not be relied upon as a binding
              policy.
            </p>
          </div>

          <p className="mt-8 font-sans text-xs uppercase tracking-[0.2em] text-stone">
            Last updated: {lastUpdated}
          </p>

          <div className="mt-12 space-y-12">
            {sections.map((section, index) => (
              <section key={section.heading} aria-labelledby={`policy-${index}`}>
                <h2
                  id={`policy-${index}`}
                  className="font-display text-3xl leading-tight text-midnight sm:text-4xl"
                >
                  {section.heading}
                </h2>
                {section.paragraphs.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="mt-5 text-base leading-8 text-charcoal/75"
                  >
                    {paragraph}
                  </p>
                ))}
                {section.bullets ? (
                  <ul className="mt-5 list-disc space-y-3 pl-5 text-base leading-8 text-charcoal/75 marker:text-champagne">
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}
          </div>

          <div className="mt-14 border-t border-midnight/15 pt-8">
            <p className="text-sm leading-7 text-charcoal/70">
              Questions about this draft can be directed to the fictional
              Elevora demonstration team at{" "}
              <span className="font-medium text-midnight">{contactEmail}</span>.
              This address is not monitored.
            </p>
          </div>
        </div>
      </Container>
    </>
  );
}

export default PolicyDocument;