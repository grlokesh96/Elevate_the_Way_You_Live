import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The requested Elevora page could not be found.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return (
    <main
      id="main-content"
      className="flex min-h-[88svh] items-center bg-midnight pb-24 pt-40 text-ivory"
    >
      <Container>
        <div className="max-w-3xl">
          <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.36em] text-champagne">
            404 · Page not found
          </p>
          <h1 className="mt-7 font-display text-[clamp(3.2rem,7vw,6.5rem)] leading-[0.98] [text-wrap:balance]">
            This address does not exist.
          </h1>
          <p className="mt-7 max-w-xl text-base leading-8 text-ivory/65">
            The page may have moved, or it may belong to a future Elevora
            chapter that has not opened yet. Return to a working destination
            below.
          </p>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/">
                <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                Return home
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/about">About Elevora</Link>
            </Button>
          </div>
        </div>
      </Container>
    </main>
  );
}