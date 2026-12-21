import Image from "next/image";

import { PROPERTY_CATEGORY_LABELS } from "@/constants/site";
import { formatAreaSqft, formatInr, formatInrCrore } from "@/lib/utils";
import type { Listing } from "@/types";

interface ListingCardProps {
  listing: Listing;
}

/** Editorial demonstration listing — no link until listing detail routes ship. */
export function ListingCard({ listing }: ListingCardProps) {
  const isUnderOffer = listing.status === "under-offer";

  return (
    <article className="group border-t border-midnight/15 pt-5">
      <div className="relative aspect-[4/3] overflow-hidden bg-charcoal">
        <Image
          src={listing.image.src}
          alt={listing.image.alt}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.035]"
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4">
          <span className="bg-midnight/85 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.24em] text-champagne backdrop-blur-sm">
            Demo listing
          </span>
          {isUnderOffer ? (
            <span className="bg-ivory/90 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.24em] text-midnight">
              Under offer
            </span>
          ) : null}
        </div>
      </div>

      <div className="pt-7">
        <div className="flex flex-wrap items-center justify-between gap-3 font-sans text-[10px] uppercase tracking-[0.24em] text-stone">
          <span>{PROPERTY_CATEGORY_LABELS[listing.category]}</span>
          <span>{listing.location.locality}</span>
        </div>
        <h3 className="mt-4 font-display text-3xl leading-tight text-midnight sm:text-[2rem]">
          {listing.title}
        </h3>
        <p className="mt-4 text-sm leading-7 text-charcoal/70">{listing.summary}</p>

        <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-t border-midnight/10 pt-5 font-sans text-xs text-charcoal/80">
          <div>
            <dt className="sr-only">Configuration</dt>
            <dd>
              {listing.bedrooms ? `${listing.bedrooms} BHK` : "Villa"}
              {listing.bathrooms ? ` · ${listing.bathrooms} Bath` : ""}
            </dd>
          </div>
          <div>
            <dt className="sr-only">Area</dt>
            <dd>{formatAreaSqft(listing.areaSqft)}</dd>
          </div>
        </dl>

        <p className="mt-6 font-sans text-lg tracking-wide text-midnight">
          {formatInr(listing.priceInr)}
          <span className="ml-3 text-xs uppercase tracking-[0.18em] text-stone">
            {formatInrCrore(listing.priceInr)}
          </span>
        </p>
      </div>
    </article>
  );
}