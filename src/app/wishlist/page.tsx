"use client";

import Link from "next/link";
import { ArrowLeft, Calculator, Columns3, Heart, Trash2 } from "lucide-react";

import { Container, SectionHeading } from "@/components/layout/container";
import { PropertyCard } from "@/components/properties/property-card";
import { Button } from "@/components/ui/button";
import { useAdminDataStore } from "@/store/use-admin-data-store";
import { getEmiUrl } from "@/lib/compare";
import { useMounted } from "@/hooks/use-reduced-motion";
import {
  useElevoraStore,
  useElevoraStoreHydration,
} from "@/store/use-elevora-store";

export default function WishlistPage() {
  useElevoraStoreHydration();
  const mounted = useMounted();
  const wishlistIds = useElevoraStore((state) => state.wishlistIds);
  const removeFromWishlist = useElevoraStore(
    (state) => state.removeFromWishlist,
  );
  const clearWishlist = useElevoraStore((state) => state.clearWishlist);
  const setEmiListing = useElevoraStore((state) => state.setEmiListing);

  const properties = useAdminDataStore((state) => state.properties);
  const listings = wishlistIds
    .map((id) => properties.find((listing) => listing.id === id))
    .filter((listing) => listing !== undefined);

  return (
    <main id="main-content">
      <section className="bg-midnight pb-16 pt-36 text-ivory sm:pb-20 sm:pt-44">
        <Container>
          <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.34em] text-champagne">
            Elevora · Guest wishlist
          </p>
          <h1 className="mt-7 max-w-5xl font-display text-[clamp(3.2rem,7vw,6.5rem)] leading-[0.96] [text-wrap:balance]">
            Your saved residences.
          </h1>
          <p className="mt-8 max-w-2xl text-base leading-8 text-ivory/65 sm:text-lg">
            A personal shortlist stored on this device only. No account, email
            or server profile is required.
          </p>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading
              eyebrow="Local shortlist"
              title="Homes worth returning to."
              description={
                mounted
                  ? `${listings.length} ${listings.length === 1 ? "residence" : "residences"} saved in this browser.`
                  : "Loading your local shortlist…"
              }
            />
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="dark">
                <Link href="/properties">
                  <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                  Browse properties
                </Link>
              </Button>
              {listings.length > 0 ? (
                <Button type="button" variant="outline" onClick={clearWishlist}>
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                  Clear wishlist
                </Button>
              ) : null}
            </div>
          </div>

          {!mounted ? (
            <div className="mt-12 grid gap-7 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }, (_, index) => (
                <div
                  key={index}
                  className="h-[520px] animate-pulse border border-midnight/10 bg-white"
                  aria-hidden="true"
                />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="mt-12 border border-dashed border-midnight/25 bg-white px-6 py-16 text-center sm:py-20">
              <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-champagne/15 text-champagne">
                <Heart aria-hidden="true" className="h-6 w-6" />
              </span>
              <h2 className="mt-6 font-display text-4xl text-midnight">
                No saved residences yet
              </h2>
              <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-charcoal/65">
                Use the wishlist button on any property card or detail page to
                build a personal shortlist. It will stay in this browser after
                you refresh.
              </p>
              <Button asChild variant="dark" className="mt-8">
                <Link href="/properties">Explore properties</Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="mt-12 grid gap-7 md:grid-cols-2 xl:grid-cols-3">
                {listings.map((listing) => (
                  <div key={listing.id} className="flex h-full flex-col">
                    <PropertyCard
                      listing={listing}
                      detailsHref={`/properties/${listing.slug}`}
                    />
                    <div className="-mt-px grid grid-cols-2 gap-2 border border-t-0 border-midnight/12 bg-white p-4">
                      <Button asChild variant="dark" size="sm">
                        <Link
                          href={getEmiUrl(listing.id)}
                          onClick={() => setEmiListing(listing.id)}
                        >
                          <Calculator aria-hidden="true" className="h-3.5 w-3.5" />
                          EMI
                        </Link>
                      </Button>
                      <button
                        type="button"
                        onClick={() => removeFromWishlist(listing.id)}
                        className="inline-flex h-10 items-center justify-center gap-2 border border-midnight/20 px-3 font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-charcoal/70 transition-colors hover:border-champagne"
                        aria-label={`Remove ${listing.title} from wishlist`}
                      >
                        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-12 flex flex-col gap-4 border border-midnight/15 bg-[#f1ece3] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
                <div>
                  <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-stone">
                    Next step
                  </p>
                  <p className="mt-2 font-display text-3xl text-midnight">
                    Compare your favourites side by side.
                  </p>
                  <p className="mt-2 text-sm text-charcoal/65">
                    Add up to four properties and compare price, area, amenities
                    and possession.
                  </p>
                </div>
                <Button asChild variant="dark" size="lg">
                  <Link href="/compare">
                    <Columns3 aria-hidden="true" className="h-4 w-4" />
                    Open comparison
                  </Link>
                </Button>
              </div>
            </>
          )}
        </Container>
      </section>
    </main>
  );
}
