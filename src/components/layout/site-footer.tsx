import Link from "next/link";

import { Logo } from "@/components/layout/logo";
import { Container } from "@/components/layout/container";
import {
  AdminLink,
  CompareLink,
  EmiLink,
  WishlistLink,
} from "@/components/properties/property-tool-actions";
import {
  DEMO_NOTICE,
  HOME_SECTION_LINKS,
  LEGAL_NAV_LINKS,
  PRIMARY_NAV_LINKS,
  RESIDENCES_LINK,
  SCHEDULE_VISIT_LINK,
  SITE,
} from "@/constants/site";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-midnight text-ivory">
      <Container className="py-16 sm:py-20">
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="max-w-sm lg:col-span-3">
            <Logo />
            <p className="mt-7 font-display text-3xl leading-snug text-ivory">
              {SITE.tagline}
            </p>
            <p className="mt-5 text-sm leading-7 text-ivory/55">
              Architecture-led residences in {SITE.location}. A fictional brand
              experience created for demonstration, with 15 sample homes and
              procedural 3D architecture.
            </p>
            <Link
              href={RESIDENCES_LINK.href}
              className="mt-7 inline-flex border-b border-champagne pb-2 font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-champagne transition-colors hover:text-ivory"
            >
              {RESIDENCES_LINK.label}
            </Link>
          </div>

          <nav aria-label="Footer navigation" className="lg:col-span-2">
            <h2 className="font-sans text-[10px] font-semibold uppercase tracking-[0.3em] text-champagne">
              Explore
            </h2>
            <ul className="mt-6 space-y-4">
              {PRIMARY_NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-ivory/65 transition-colors hover:text-champagne"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              {HOME_SECTION_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-ivory/65 transition-colors hover:text-champagne"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Property tools" className="lg:col-span-2">
            <h2 className="font-sans text-[10px] font-semibold uppercase tracking-[0.3em] text-champagne">
              Guest tools
            </h2>
            <ul className="mt-6 space-y-4">
              <li>
                <WishlistLink />
              </li>
              <li>
                <CompareLink />
              </li>
              <li>
                <EmiLink />
              </li>
              <li>
                <Link
                  href={SCHEDULE_VISIT_LINK.href}
                  className="font-sans text-[11px] font-medium uppercase tracking-[0.24em] text-ivory/75 transition-colors hover:text-champagne"
                >
                  {SCHEDULE_VISIT_LINK.label}
                </Link>
              </li>
              <li>
                <AdminLink />
              </li>
            </ul>
            <p className="mt-8 max-w-[16rem] text-xs leading-6 text-ivory/40">
              Guest choices are stored on this device only. No account is
              required.
            </p>
          </nav>

          <nav aria-label="Legal navigation" className="lg:col-span-2">
            <h2 className="font-sans text-[10px] font-semibold uppercase tracking-[0.3em] text-champagne">
              Legal
            </h2>
            <ul className="mt-6 space-y-4">
              {LEGAL_NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-ivory/65 transition-colors hover:text-champagne"
                  >
                    {link.label}
                    <span className="ml-2 text-[9px] uppercase tracking-[0.2em] text-stone">
                      Draft
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-3">
            <h2 className="font-sans text-[10px] font-semibold uppercase tracking-[0.3em] text-champagne">
              Demonstration contact
            </h2>
            <address className="mt-6 space-y-4 text-sm not-italic leading-7 text-ivory/65">
              <p>
                Gachibowli, Hyderabad
                <br />
                Telangana 500032, India
              </p>
              <p>
                {SITE.email}
                <br />
                {SITE.phone}
              </p>
            </address>
            <p className="mt-4 text-[10px] uppercase tracking-[0.18em] text-stone">
              Fictional details — not monitored
            </p>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-5 border-t border-white/10 pt-8 text-xs leading-6 text-ivory/45 sm:flex-row sm:items-start sm:justify-between">
          <p className="max-w-2xl">{DEMO_NOTICE}</p>
          <p className="shrink-0">© {year} Elevora. Phase 02 demonstration.</p>
        </div>
      </Container>
    </footer>
  );
}

export default SiteFooter;