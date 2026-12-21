import Link from "next/link";
import { WifiOff } from "lucide-react";

import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";

export default function OfflinePage() {
  return (
    <main
      id="main-content"
      className="flex min-h-[80svh] items-center bg-midnight py-32 text-ivory"
    >
      <Container>
        <div className="max-w-3xl">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-champagne/50 text-champagne">
            <WifiOff aria-hidden="true" className="h-6 w-6" />
          </span>
          <p className="mt-7 font-sans text-[11px] font-semibold uppercase tracking-[0.34em] text-champagne">
            Elevora · Offline
          </p>
          <h1 className="mt-6 font-display text-5xl leading-[0.98] sm:text-6xl">
            You are offline.
          </h1>
          <p className="mt-7 max-w-xl text-base leading-8 text-ivory/65">
            This page has not been cached yet. Reconnect to continue browsing,
            or return to the homepage if it is available offline.
          </p>
          <div className="mt-10">
            <Button asChild size="lg">
              <Link href="/">Return home</Link>
            </Button>
          </div>
        </div>
      </Container>
    </main>
  );
}
