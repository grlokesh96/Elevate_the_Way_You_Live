"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  Bath,
  BedDouble,
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Heart,
  MapPin,
  Maximize2,
} from "lucide-react";
import { useState } from "react";

import { PropertyPreviewDialog } from "@/components/properties/property-preview-dialog";
import { Button } from "@/components/ui/button";
import { PROJECT_STATUS_LABELS } from "@/constants/property";
import { PROPERTY_CATEGORY_LABELS } from "@/constants/site";
import { useMounted } from "@/hooks/use-reduced-motion";
import { getProjectById } from "@/data";
import { getEmiUrl } from "@/lib/compare";
import { formatAreaSqft, formatInr, formatInrCrore, cn } from "@/lib/utils";
import {
  MAX_COMPARE_ITEMS,
  useElevoraStore,
  useElevoraStoreHydration,
} from "@/store/use-elevora-store";
import type { Listing } from "@/types";

type PreviewTab = "gallery" | "3d" | "details";

interface PropertyCardProps {
  listing: Listing;
  /** When supplied, "View Details" navigates to the full property route. */
  detailsHref?: string;
  variant?: "grid" | "list";
}

export function PropertyCard({
  listing,
  detailsHref,
  variant = "grid",
}: PropertyCardProps) {
  const [imageIndex, setImageIndex] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState<PreviewTab>("gallery");
  const [notice, setNotice] = useState("");
  const mounted = useMounted();
  useElevoraStoreHydration();
  const wishlistIds = useElevoraStore((state) => state.wishlistIds);
  const compareIds = useElevoraStore((state) => state.compareIds);
  const toggleWishlist = useElevoraStore((state) => state.toggleWishlist);
  const toggleCompare = useElevoraStore((state) => state.toggleCompare);
  const setEmiListing = useElevoraStore((state) => state.setEmiListing);

  const gallery = listing.gallery.length > 0 ? listing.gallery : [listing.image];
  const project = listing.projectId ? getProjectById(listing.projectId) : null;
  const resolvedDetailsHref = detailsHref ?? `/properties/${listing.slug}`;
  const isList = variant === "list";
  const wishlisted = mounted && wishlistIds.includes(listing.id);
  const compared = mounted && compareIds.includes(listing.id);
  const statusLabel =
    listing.status === "under-offer"
      ? "Under offer"
      : listing.status === "sold"
        ? "Sold"
        : PROJECT_STATUS_LABELS[listing.constructionStatus];

  const openPreview = (tab: PreviewTab) => {
    setPreviewTab(tab);
    setPreviewOpen(true);
  };

  const moveImage = (direction: 1 | -1) => {
    setImageIndex((index) => (index + direction + gallery.length) % gallery.length);
  };

  return (
    <>
      <motion.article
        layout
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -16 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "group flex h-full border border-midnight/12 bg-white",
          isList ? "flex-col sm:flex-row" : "flex-col",
        )}
        data-listing-id={listing.id}
      >
        <div
          className={cn(
            "relative overflow-hidden bg-charcoal",
            isList ? "aspect-[4/3] shrink-0 sm:aspect-auto sm:w-[42%]" : "aspect-[4/3]",
          )}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${listing.id}-${imageIndex}`}
              className="absolute inset-0"
              initial={{ opacity: 0.2, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            >
              <Image
                src={gallery[imageIndex].src}
                alt={gallery[imageIndex].alt}
                fill
                sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 100vw"
                className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.035]"
              />
            </motion.div>
          </AnimatePresence>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-midnight/55 via-transparent to-midnight/20"
          />

          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-4">
            <div className="flex flex-wrap gap-2">
              <span className="bg-midnight/85 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.22em] text-champagne backdrop-blur-sm">
                Demo listing
              </span>
              {listing.status !== "available" ? (
                <span className="bg-ivory/90 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.22em] text-midnight">
                  {listing.status === "under-offer" ? "Under offer" : "Sold"}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => toggleWishlist(listing.id)}
              aria-pressed={wishlisted}
              aria-label={
                wishlisted
                  ? `Remove ${listing.title} from wishlist`
                  : `Save ${listing.title} to wishlist`
              }
              className={cn(
                "inline-flex h-11 w-11 items-center justify-center border backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne",
                wishlisted
                  ? "border-champagne bg-champagne text-midnight"
                  : "border-white/25 bg-midnight/60 text-ivory hover:border-champagne hover:text-champagne",
              )}
            >
              <Heart
                aria-hidden="true"
                className={cn("h-4 w-4", wishlisted && "fill-current")}
                strokeWidth={1.6}
              />
            </button>
          </div>

          {gallery.length > 1 ? (
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => moveImage(-1)}
                  aria-label={`Previous image of ${listing.title}`}
                  className="inline-flex h-10 w-10 items-center justify-center bg-midnight/75 text-ivory transition-colors hover:bg-champagne hover:text-midnight"
                >
                  <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveImage(1)}
                  aria-label={`Next image of ${listing.title}`}
                  className="inline-flex h-10 w-10 items-center justify-center bg-midnight/75 text-ivory transition-colors hover:bg-champagne hover:text-midnight"
                >
                  <ChevronRight aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
              <span className="bg-midnight/75 px-3 py-2 font-sans text-[9px] tracking-[0.2em] text-ivory">
                {imageIndex + 1} / {gallery.length}
              </span>
            </div>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2 font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
            <span>{PROPERTY_CATEGORY_LABELS[listing.category]}</span>
            <span>{statusLabel}</span>
          </div>
          <h3 className="mt-4 font-display text-[1.75rem] leading-tight text-midnight sm:text-3xl">
            {listing.title}
          </h3>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-charcoal/65">
            <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-champagne" />
            {listing.location.locality}, Hyderabad
            {project ? (
              <Link
                href={`/projects/${project.slug}`}
                className="ml-1 border-b border-midnight/25 font-sans text-[9px] uppercase tracking-[0.18em] text-charcoal/70 transition-colors hover:border-champagne hover:text-midnight"
              >
                {project.name}
              </Link>
            ) : null}
          </p>
          <p className="mt-4 text-sm leading-7 text-charcoal/65">
            {listing.summary}
          </p>

          <dl className="mt-6 grid grid-cols-3 gap-3 border-y border-midnight/10 py-5 text-center">
            <div>
              <dt className="sr-only">Bedrooms</dt>
              <dd className="flex flex-col items-center gap-1.5 font-sans text-xs text-charcoal/80">
                <BedDouble aria-hidden="true" className="h-4 w-4 text-champagne" />
                {listing.bedrooms ? `${listing.bedrooms} BHK` : "Plot"}
              </dd>
            </div>
            <div className="border-x border-midnight/10">
              <dt className="sr-only">Bathrooms</dt>
              <dd className="flex flex-col items-center gap-1.5 font-sans text-xs text-charcoal/80">
                <Bath aria-hidden="true" className="h-4 w-4 text-champagne" />
                {listing.bathrooms ? `${listing.bathrooms} Bath` : "—"}
              </dd>
            </div>
            <div>
              <dt className="sr-only">Built-up area</dt>
              <dd className="flex flex-col items-center gap-1.5 font-sans text-xs text-charcoal/80">
                <Maximize2 aria-hidden="true" className="h-4 w-4 text-champagne" />
                {formatAreaSqft(listing.areaSqft)}
              </dd>
            </div>
          </dl>

          <div className="mt-6">
            <p className="font-sans text-lg tracking-wide text-midnight">
              {formatInr(listing.priceInr)}
            </p>
            <p className="mt-1 font-sans text-[10px] uppercase tracking-[0.2em] text-stone">
              {formatInrCrore(listing.priceInr)} · {listing.possessionLabel}
            </p>
          </div>

          {notice ? (
            <p role="status" className="mt-4 text-xs leading-6 text-charcoal/70">
              {notice}
            </p>
          ) : null}

          <div className="mt-auto grid grid-cols-2 gap-2 pt-7">
            <Button asChild variant="dark" size="sm">
              <Link href={resolvedDetailsHref}>
                <Maximize2 aria-hidden="true" className="h-3.5 w-3.5" />
                View Details
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-midnight/25 text-midnight hover:border-champagne hover:text-midnight"
              onClick={() => openPreview("3d")}
            >
              <Box aria-hidden="true" className="h-3.5 w-3.5" />
              Explore in 3D
            </Button>
            <button
              type="button"
              onClick={() => toggleWishlist(listing.id)}
              aria-pressed={wishlisted}
              className={cn(
                "inline-flex h-10 items-center justify-center gap-2 border px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors",
                wishlisted
                  ? "border-champagne bg-champagne/15 text-midnight"
                  : "border-midnight/20 text-charcoal/75 hover:border-champagne",
              )}
            >
              <Heart
                aria-hidden="true"
                className={cn("h-3.5 w-3.5", wishlisted && "fill-current")}
              />
              {wishlisted ? "Wishlisted" : "Wishlist"}
            </button>
            <button
              type="button"
              onClick={() => {
                const result = toggleCompare(listing.id);
                if (result.limitReached) {
                  setNotice(
                    `You can compare up to ${MAX_COMPARE_ITEMS} residences at a time. Remove one to add another.`,
                  );
                } else {
                  setNotice(
                    result.added
                      ? "Added to the local compare tray."
                      : "Removed from the local compare tray.",
                  );
                }
              }}
              aria-pressed={compared}
              className={cn(
                "inline-flex h-10 items-center justify-center gap-2 border px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors",
                compared
                  ? "border-champagne bg-champagne/15 text-midnight"
                  : "border-midnight/20 text-charcoal/75 hover:border-champagne",
              )}
            >
              {compared ? (
                <Check aria-hidden="true" className="h-3.5 w-3.5" />
              ) : (
                <Columns3 aria-hidden="true" className="h-3.5 w-3.5" />
              )}
              {compared ? "Comparing" : "Compare"}
            </button>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-midnight/10 pt-4 font-sans text-[9px] font-semibold uppercase tracking-[0.16em]">
            <Link
              href="/wishlist"
              className="text-charcoal/65 transition-colors hover:text-midnight"
            >
              Wishlist
            </Link>
            <Link
              href="/compare"
              className="text-charcoal/65 transition-colors hover:text-midnight"
            >
              Compare
            </Link>
            <Link
              href={getEmiUrl(listing.id)}
              onClick={() => setEmiListing(listing.id)}
              className="text-charcoal/65 transition-colors hover:text-midnight"
            >
              EMI
            </Link>
          </div>
        </div>
      </motion.article>

      <PropertyPreviewDialog
        key={`${listing.id}-${previewOpen}-${previewTab}`}
        listing={listing}
        open={previewOpen}
        initialTab={previewTab}
        onOpenChange={setPreviewOpen}
      />
    </>
  );
}

export default PropertyCard;