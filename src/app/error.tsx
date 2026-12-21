"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error("Elevora page error", error);
    }
  }, [error]);

  return (
    <main
      id="main-content"
      className="flex min-h-[80svh] items-center bg-midnight py-32 text-ivory"
    >
      <div className="mx-auto w-full max-w-[1440px] px-6 sm:px-10 lg:px-16">
        <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.34em] text-champagne">
          Elevora · Unexpected error
        </p>
        <h1 className="mt-7 max-w-3xl font-display text-5xl leading-[0.98] sm:text-6xl">
          Something interrupted this view.
        </h1>
        <p className="mt-7 max-w-xl text-base leading-8 text-ivory/65">
          The page could not be displayed. Try again, or continue exploring a
          different part of the demonstration.
        </p>
        {error.digest ? (
          <p className="mt-4 font-mono text-xs text-ivory/40">
            Reference: {error.digest}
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
    </main>
  );
}
