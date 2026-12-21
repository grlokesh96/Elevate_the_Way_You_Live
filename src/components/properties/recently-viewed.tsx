"use client";

import Image from "next/image";
import Link from "next/link";
import { Clock3, X } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

import {
  clearRecentlyViewed,
  getRecentlyViewed,
  recordRecentlyViewed,
} from "@/lib/recently-viewed";
import { formatInrCrore } from "@/lib/utils";
import type { Listing } from "@/types";

function subscribe(callback: () => void) {
  window.addEventListener("elevora:recently-viewed", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("elevora:recently-viewed", callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot() {
  return getRecentlyViewed().join("|");
}

function getServerSnapshot() {
  return "";
}

function useRecentlyViewed() {
  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  return snapshot ? snapshot.split("|") : [];
}

export function RecentlyViewedRecorder({ listingId }: { listingId: string }) {
  useEffect(() => {
    recordRecentlyViewed(listingId);
  }, [listingId]);
  return null;
}

export function RecentlyViewedSection({
  listings,
  currentListingId,
}: {
  listings: Listing[];
  currentListingId?: string;
}) {
  const record = useRecentlyViewed();
  const recentListings = record
    .filter((id) => id !== currentListingId)
    .map((id) => listings.find((listing) => listing.id === id))
    .filter((listing): listing is Listing => listing !== undefined)
    .slice(0, 4);

  if (recentListings.length === 0) return null;

  return (
    <section aria-labelledby="recently-viewed-title" className="mt-16">
      <div className="flex items-end justify-between gap-5 border-b border-midnight/15 pb-5">
        <div>
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-stone">
            Your local history
          </p>
          <h2
            id="recently-viewed-title"
            className="mt-3 font-display text-3xl text-midnight sm:text-4xl"
          >
            Recently viewed
          </h2>
        </div>
        <button
          type="button"
          onClick={() => clearRecentlyViewed()}
          className="inline-flex items-center gap-2 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-stone transition-colors hover:text-midnight"
        >
          <X aria-hidden="true" className="h-3.5 w-3.5" />
          Clear history
        </button>
      </div>
      <ul className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {recentListings.map((listing) => (
          <li key={listing.id}>
            <Link
              href={`/properties/${listing.slug}`}
              className="group block border border-midnight/12 bg-white"
            >
              <span className="relative block aspect-[4/3] overflow-hidden bg-charcoal">
                <Image
                  src={listing.image.src}
                  alt={listing.image.alt}
                  fill
                  sizes="(min-width: 1024px) 25vw, 50vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </span>
              <span className="block p-5">
                <span className="flex items-center gap-2 font-sans text-[9px] uppercase tracking-[0.2em] text-stone">
                  <Clock3 aria-hidden="true" className="h-3 w-3" />
                  Recently viewed
                </span>
                <span className="mt-2 block font-display text-2xl leading-tight text-midnight">
                  {listing.title}
                </span>
                <span className="mt-2 block text-xs text-charcoal/65">
                  {listing.location.locality} · {formatInrCrore(listing.priceInr)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default RecentlyViewedSection;