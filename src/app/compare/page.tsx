"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Calculator,
  CheckCircle2,
  Columns3,
  Plus,
  Trash2,
  X,
} from "lucide-react";

import { Container, SectionHeading } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import {
  COMPARE_MAX_ITEMS,
  COMPARE_ROWS,
  getComparisonUrl,
  isRowDifferent,
} from "@/lib/compare";
import { useAdminDataStore } from "@/store/use-admin-data-store";
import { useMounted } from "@/hooks/use-reduced-motion";
import {
  MAX_COMPARE_ITEMS,
  useElevoraStore,
  useElevoraStoreHydration,
} from "@/store/use-elevora-store";

export default function ComparePage() {
  useElevoraStoreHydration();
  const mounted = useMounted();
  const compareIds = useElevoraStore((state) => state.compareIds);
  const removeFromCompare = useElevoraStore(
    (state) => state.removeFromCompare,
  );
  const clearCompare = useElevoraStore((state) => state.clearCompare);
  const setEmiListing = useElevoraStore((state) => state.setEmiListing);

  const properties = useAdminDataStore((state) => state.properties);
  const listings = compareIds
    .map((id) => properties.find((listing) => listing.id === id))
    .filter((listing) => listing !== undefined)
    .slice(0, COMPARE_MAX_ITEMS);

  const differenceCount = COMPARE_ROWS.filter((row) =>
    isRowDifferent(listings, row),
  ).length;

  return (
    <main id="main-content">
      <section className="bg-midnight pb-16 pt-36 text-ivory sm:pb-20 sm:pt-44">
        <Container>
          <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.34em] text-champagne">
            Elevora · Property comparison
          </p>
          <h1 className="mt-7 max-w-5xl font-display text-[clamp(3.2rem,7vw,6.5rem)] leading-[0.96] [text-wrap:balance]">
            Compare with clarity.
          </h1>
          <p className="mt-8 max-w-2xl text-base leading-8 text-ivory/65 sm:text-lg">
            Up to four fictional residences side by side. Differences are
            highlighted, and your selection stays on this device after refresh.
          </p>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              eyebrow="Local comparison"
              title="The details that matter."
              description={
                mounted
                  ? `${listings.length} of ${MAX_COMPARE_ITEMS} slots used · ${differenceCount} highlighted differences.`
                  : "Loading your local comparison…"
              }
            />
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="dark">
                <Link href="/properties">
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  Add properties
                </Link>
              </Button>
              {listings.length > 0 ? (
                <Button type="button" variant="outline" onClick={clearCompare}>
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                  Clear comparison
                </Button>
              ) : null}
            </div>
          </div>

          {!mounted ? (
            <div className="mt-12 h-96 animate-pulse border border-midnight/10 bg-white" />
          ) : listings.length === 0 ? (
            <div className="mt-12 border border-dashed border-midnight/25 bg-white px-6 py-16 text-center sm:py-20">
              <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-champagne/15 text-champagne">
                <Columns3 aria-hidden="true" className="h-6 w-6" />
              </span>
              <h2 className="mt-6 font-display text-4xl text-midnight">
                Start a comparison
              </h2>
              <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-charcoal/65">
                Add up to four properties using the compare buttons on property
                cards or detail pages. A fifth property is rejected until you
                remove one.
              </p>
              <Button asChild variant="dark" className="mt-8">
                <Link href="/properties">Choose properties</Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {listings.map((listing) => (
                  <article
                    key={listing.id}
                    className="border border-midnight/12 bg-white"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-charcoal">
                      <Image
                        src={listing.image.src}
                        alt={listing.image.alt}
                        fill
                        sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
                        className="object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeFromCompare(listing.id)}
                        className="absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center bg-midnight/80 text-ivory transition-colors hover:bg-champagne hover:text-midnight"
                        aria-label={`Remove ${listing.title} from comparison`}
                      >
                        <X aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="p-5">
                      <p className="font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                        {listing.location.locality}
                      </p>
                      <h2 className="mt-2 font-display text-2xl leading-tight text-midnight">
                        {listing.title}
                      </h2>
                      <p className="mt-3 font-sans text-sm text-charcoal">
                        {listing.priceInr.toLocaleString("en-IN", {
                          style: "currency",
                          currency: "INR",
                          maximumFractionDigits: 0,
                        })}
                      </p>
                      <div className="mt-5 grid grid-cols-2 gap-2">
                        <Button asChild variant="dark" size="sm">
                          <Link href={`/properties/${listing.slug}`}>
                            Details
                          </Link>
                        </Button>
                        <Button asChild variant="outline" size="sm">
                          <Link
                            href={`/emi-calculator?property=${encodeURIComponent(listing.id)}`}
                            onClick={() => setEmiListing(listing.id)}
                          >
                            <Calculator aria-hidden="true" className="h-3.5 w-3.5" />
                            EMI
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </article>
                ))}
                {listings.length < MAX_COMPARE_ITEMS ? (
                  <Link
                    href="/properties"
                    className="flex min-h-[340px] flex-col items-center justify-center border border-dashed border-midnight/25 bg-white p-8 text-center transition-colors hover:border-champagne"
                  >
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-champagne/15 text-champagne">
                      <Plus aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <span className="mt-5 font-display text-2xl text-midnight">
                      Add another property
                    </span>
                    <span className="mt-2 text-xs text-charcoal/60">
                      {MAX_COMPARE_ITEMS - listings.length} slots remaining
                    </span>
                  </Link>
                ) : null}
              </div>

              <div className="mt-10 flex items-center gap-3 text-xs text-charcoal/65">
                <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-champagne" />
                Rows with differences are highlighted in warm gold. Values are
                demonstration data, not a recommendation.
              </div>

              <div className="mt-5 overflow-x-auto border border-midnight/15 bg-white">
                <table className="w-full min-w-[840px] border-collapse text-left">
                  <caption className="sr-only">
                    Comparison of {listings.length} fictional properties
                  </caption>
                  <thead>
                    <tr className="border-b border-midnight/15 bg-midnight text-ivory">
                      <th
                        scope="col"
                        className="sticky left-0 z-10 bg-midnight px-5 py-4 font-sans text-[9px] uppercase tracking-[0.22em] text-champagne"
                      >
                        Feature
                      </th>
                      {listings.map((listing) => (
                        <th
                          key={listing.id}
                          scope="col"
                          className="px-5 py-4 font-display text-xl leading-snug"
                        >
                          {listing.title}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {COMPARE_ROWS.map((row) => {
                      const different = isRowDifferent(listings, row);
                      return (
                        <tr
                          key={row.id}
                          data-different={different ? "true" : "false"}
                          className={`border-b border-midnight/10 ${
                            different ? "bg-champagne/[0.09]" : ""
                          }`}
                        >
                          <th
                            scope="row"
                            className={`sticky left-0 z-10 px-5 py-5 font-sans text-[10px] uppercase tracking-[0.2em] ${
                              different
                                ? "bg-[#f3e9d4] text-midnight"
                                : "bg-white text-stone"
                            }`}
                          >
                            {row.label}
                            {different ? (
                              <span className="mt-1 block text-[8px] tracking-[0.18em] text-[#8a6b34]">
                                Different
                              </span>
                            ) : null}
                          </th>
                          {listings.map((listing) => (
                            <td
                              key={listing.id}
                              className={`px-5 py-5 align-top text-sm leading-6 ${
                                different
                                  ? "font-medium text-midnight"
                                  : "text-charcoal/70"
                              }`}
                            >
                              {row.getValue(listing)}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                    <tr>
                      <th
                        scope="row"
                        className="sticky left-0 z-10 bg-white px-5 py-5"
                      />
                      {listings.map((listing) => (
                        <td key={listing.id} className="px-5 py-5">
                          <button
                            type="button"
                            onClick={() => removeFromCompare(listing.id)}
                            className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-stone underline underline-offset-4 hover:text-midnight"
                          >
                            Remove
                          </button>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-6 text-charcoal/55">
                  Carpet area is an illustrative estimate derived from the
                  fictional built-up area for this demonstration.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    const url = `${window.location.origin}${getComparisonUrl("/compare", compareIds)}`;
                    try {
                      await navigator.clipboard.writeText(url);
                    } catch {
                      // The comparison itself remains available locally.
                    }
                  }}
                >
                  Copy comparison link
                </Button>
              </div>
            </>
          )}
        </Container>
      </section>
    </main>
  );
}
