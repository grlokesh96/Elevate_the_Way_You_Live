import type { Metadata } from "next";

import { PolicyDocument, type PolicySection } from "@/components/layout/policy-document";

export const metadata: Metadata = {
  title: "Terms (Draft)",
  description:
    "Draft terms for the Elevora demonstration website. All residences, projects, prices and contact details are fictional.",
  alternates: {
    canonical: "/terms",
  },
};

const sections: PolicySection[] = [
  {
    heading: "1. Acceptance of these draft terms",
    paragraphs: [
      "These draft Terms describe the intended conditions for using the Elevora demonstration website. By browsing the website, you acknowledge this demonstration status and these draft terms. If you do not agree, please discontinue use.",
      "These terms are a Phase 01 draft, not a legally reviewed agreement. They will need revision before any real service, account or transaction is offered.",
    ],
  },
  {
    heading: "2. Demonstration content only",
    paragraphs: [
      "Elevora is a fictional brand. Every residence, project, tower, floor, unit, room, image, price, dimension, availability status and contact detail is sample or illustrative content. Nothing on the website is a real property listing, offer, invitation to invest, availability commitment or contractual representation.",
      "Prices are displayed in Indian Rupees and areas in square feet to demonstrate formatting only. They do not represent market values and must not be used for financial, legal, architectural or purchasing decisions.",
    ],
  },
  {
    heading: "3. No accounts or transactions",
    paragraphs: [
      "Phase 01 does not provide account registration, authentication, payments, reservations, visit scheduling or property enquiries. Any future feature will be released with its own working flow and appropriate terms.",
    ],
  },
  {
    heading: "4. Intellectual property",
    paragraphs: [
      "The Elevora name, logo, page design, copy and original demonstration assets are provided for this project. Third-party software and font licences are documented in ASSET-LICENSES.md. Nothing in these draft terms transfers ownership of the brand or its assets.",
      "You may view and print pages for personal, non-commercial evaluation of the demonstration. You may not misrepresent the fictional properties as real, remove attribution or licence notices, or use the brand to imply endorsement.",
    ],
  },
  {
    heading: "5. Acceptable use",
    paragraphs: [
      "You agree not to misuse the website. In particular, you must not attempt to disrupt the service, probe or bypass security, scrape the site in a way that degrades performance, introduce malicious code, or use the demonstration content to deceive others.",
      "Any automated evaluation should be reasonable in frequency and must respect the technical controls of the hosting environment.",
    ],
  },
  {
    heading: "6. No professional advice",
    paragraphs: [
      "Content on the website is provided for general demonstration and design evaluation only. It is not architectural, engineering, legal, tax, financial or investment advice. You should consult an appropriately qualified professional before making a property decision.",
    ],
  },
  {
    heading: "7. Third-party links and services",
    paragraphs: [
      "Phase 01 is designed to work without third-party embeds or external credentials. If future phases link to or integrate third-party services, those services will be identified and their own terms may apply. Elevora is not responsible for third-party content or availability.",
    ],
  },
  {
    heading: "8. Availability and disclaimers",
    paragraphs: [
      "The website is provided on an “as is” and “as available” basis for demonstration. We do not warrant that it will be uninterrupted, error-free, secure, or that sample information is accurate, complete or current. Features may change or be withdrawn as the project evolves.",
      "To the extent permitted by applicable law, Elevora and its contributors disclaim implied warranties that are not expressly stated in a final written agreement.",
    ],
  },
  {
    heading: "9. Limitation of liability",
    paragraphs: [
      "To the extent permitted by applicable law, Elevora and its contributors will not be liable for indirect, incidental, special or consequential loss arising from use of, or reliance on, this demonstration website or its fictional content.",
      "Nothing in these draft terms excludes liability that cannot lawfully be excluded. A production agreement would include a complete, legally reviewed allocation of risk.",
    ],
  },
  {
    heading: "10. Governing law",
    paragraphs: [
      "If these terms are ever developed into a binding agreement, the intended governing law is the law of India, with courts at Hyderabad, Telangana, subject to mandatory consumer protections and legal review. This draft itself does not create a binding jurisdiction agreement.",
    ],
  },
  {
    heading: "11. Changes to these draft terms",
    paragraphs: [
      "We may update these terms as the website evolves. Continued use after a change means you acknowledge the revised draft. Material production changes would be presented with an appropriate notice and effective date.",
    ],
  },
];

export default function TermsPage() {
  return (
    <main id="main-content">
      <PolicyDocument
        title="Terms of Use"
        summary="The intended ground rules for exploring a fictional real estate experience — including the important limits of demonstration content."
        lastUpdated="21 December 2026"
        sections={sections}
        contactEmail="terms@elevora.example"
      />
    </main>
  );
}