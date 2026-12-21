import type { Metadata } from "next";

import { PolicyDocument, type PolicySection } from "@/components/layout/policy-document";

export const metadata: Metadata = {
  title: "Privacy Policy (Draft)",
  description:
    "Draft privacy policy for the Elevora demonstration website. No accounts, forms, analytics or tracking are active in Phase 01.",
  alternates: {
    canonical: "/privacy-policy",
  },
};

const sections: PolicySection[] = [
  {
    heading: "1. Scope and status",
    paragraphs: [
      "This draft Privacy Policy describes the intended privacy approach for the Elevora demonstration website (the “website”). It applies only to the pages made available in Phase 01: Home, About Us, Privacy Policy and Terms.",
      "Elevora is a fictional demonstration brand. The website does not offer real property listings, user accounts, payments or visit scheduling. This draft will require legal review and revision before any production service is launched.",
    ],
  },
  {
    heading: "2. Information we collect",
    paragraphs: [
      "Phase 01 does not include registration forms, contact forms, newsletter sign-ups, analytics, advertising trackers or authentication. We do not ask you to submit personal information through the website.",
      "If the website is deployed, the hosting provider may process standard technical request data such as an IP address, browser type, requested URL and timestamps in server logs. That processing is governed by the hosting provider's own terms and is used to deliver and secure the site.",
    ],
  },
  {
    heading: "3. How information may be used",
    paragraphs: [
      "Technical request data, where processed by a hosting provider, may be used to deliver pages, diagnose errors, prevent abuse and maintain security. Elevora does not sell personal information or use it for advertising in this phase.",
      "If future phases introduce accounts, saved residences, virtual tours or visit enquiries, we will update this policy and, where required, request consent before collecting new information.",
    ],
  },
  {
    heading: "4. Cookies and local storage",
    paragraphs: [
      "The Phase 01 website does not set marketing or analytics cookies and does not use browser local storage to profile visitors. Strictly necessary platform or security cookies, if introduced by a hosting provider, would be used only to operate the website.",
    ],
  },
  {
    heading: "5. Third-party services",
    paragraphs: [
      "The website is designed to run without paid services, API keys or a Supabase account. Fonts, images and icons are served locally rather than loaded from third-party content networks.",
      "Future integrations, such as maps, authentication or media hosting, will be documented here before they are enabled. Their use may involve the transfer of technical data to the relevant provider.",
    ],
  },
  {
    heading: "6. Retention and security",
    paragraphs: [
      "Because the website does not operate a visitor database in Phase 01, Elevora does not maintain account profiles or enquiry records. Hosting logs, where present, are retained according to the hosting provider's configuration.",
      "We use reasonable technical and organisational measures appropriate to a demonstration project. No method of transmission or storage is completely secure, and we cannot guarantee absolute security.",
    ],
  },
  {
    heading: "7. Your rights and choices",
    paragraphs: [
      "Depending on applicable law, you may have rights to request access to, correction of, or deletion of personal information, and to raise a concern with a relevant data protection authority. You can also disable cookies in your browser and use content-blocking tools.",
      "As this is a demonstration with no visitor accounts, there is normally no Elevora-held profile to access or delete. Any production rights request process would be described in the final policy.",
    ],
  },
  {
    heading: "8. Children's privacy",
    paragraphs: [
      "The website is a general architectural and real estate showcase. It is not directed at children and does not knowingly collect personal information from children. A production service would include age-appropriate safeguards where required.",
    ],
  },
  {
    heading: "9. Changes to this draft",
    paragraphs: [
      "We may revise this draft as new phases are built. The “Last updated” date will change when the document is edited. Material changes to a future production policy would be communicated through an appropriate notice on the website.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main id="main-content">
      <PolicyDocument
        title="Privacy Policy"
        summary="A transparent draft about the limited data involved in browsing the Elevora demonstration website — and the safeguards planned for future phases."
        lastUpdated="21 December 2026"
        sections={sections}
        contactEmail="privacy@elevora.example"
      />
    </main>
  );
}