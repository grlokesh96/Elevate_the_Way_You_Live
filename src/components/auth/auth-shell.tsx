import Link from "next/link";
import type { ReactNode } from "react";

import { Logo } from "@/components/layout/logo";
import { SITE } from "@/constants/site";

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main id="main-content" className="min-h-[100svh] bg-midnight text-ivory">
      <div className="grid min-h-[100svh] lg:grid-cols-2">
        <div className="relative hidden overflow-hidden lg:block">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(200,169,107,0.28),transparent_45%),linear-gradient(145deg,#171717,#0b0b0b)]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.16]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)",
              backgroundSize: "72px 72px",
            }}
          />
          <div className="relative flex h-full flex-col justify-between p-12 xl:p-16">
            <Logo />
            <div>
              <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.34em] text-champagne">
                {eyebrow}
              </p>
              <h1 className="mt-6 max-w-lg font-display text-6xl leading-[0.96] [text-wrap:balance] xl:text-7xl">
                {title}
              </h1>
              <p className="mt-7 max-w-md text-base leading-8 text-ivory/65">
                {description}
              </p>
            </div>
            <p className="font-display text-2xl text-ivory/75">
              {SITE.tagline}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-center px-6 pb-16 pt-32 sm:px-10 lg:px-16 lg:pt-24">
          <div className="w-full max-w-md">
            <div className="mb-10 lg:hidden">
              <Logo />
            </div>
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.3em] text-champagne lg:hidden">
              {eyebrow}
            </p>
            <h2 className="mt-4 font-display text-4xl leading-tight sm:text-5xl lg:mt-0">
              {title}
            </h2>
            <p className="mt-4 text-sm leading-7 text-ivory/60 lg:hidden">
              {description}
            </p>
            <div className="mt-8">{children}</div>
            {footer ? <div className="mt-8">{footer}</div> : null}
            <p className="mt-10 text-center font-sans text-[10px] uppercase tracking-[0.2em] text-ivory/40">
              <Link href="/" className="transition-colors hover:text-champagne">
                ← Return to Elevora
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

export default AuthShell;
