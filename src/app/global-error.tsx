"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/layout/container";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Keep the error visible in development without sending data anywhere.
    if (process.env.NODE_ENV !== "production") {
      console.error("Elevora route error", error);
    }
  }, [error]);

  return (
    <html lang="en-IN">
      <body className="min-h-screen bg-midnight font-sans text-ivory">
        <main
          id="main-content"
          className="flex min-h-screen items-center py-24"
        >
          <Container>
            <div className="max-w-3xl">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-champagne/50 text-champagne">
                <AlertTriangle aria-hidden="true" className="h-6 w-6" />
              </span>
              <p className="mt-7 font-sans text-[11px] font-semibold uppercase tracking-[0.34em] text-champagne">
                Elevora · Something went wrong
              </p>
              <h1 className="mt-6 font-display text-5xl leading-[0.98] sm:text-6xl">
                A moment of interruption.
              </h1>
              <p className="mt-7 max-w-xl text-base leading-8 text-ivory/65">
                The demonstration encountered an unexpected error. You can try
                the page again or return to a working part of Elevora. No
                personal data was transmitted.
              </p>
              {error.digest ? (
                <p className="mt-4 font-mono text-xs text-ivory/40">
                  Error reference: {error.digest}
                </p>
              ) : null}
              <div className="mt-10 flex flex-col gap-4 sm:flex-row">
                <Button type="button" size="lg" onClick={reset}>
                  <RotateCcw aria-hidden="true" className="h-4 w-4" />
                  Try again
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/">Return home</Link>
                </Button>
              </div>
            </div>
          </Container>
        </main>
      </body>
    </html>
  );
}