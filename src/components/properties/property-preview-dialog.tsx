"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { Box, CalendarDays, ChevronLeft, ChevronRight, Moon, Sun } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PROPERTY_PREVIEW_TOWERS, VILLA_PREVIEW_TOWERS } from "@/components/3d/building-specs";
import { AMENITY_LABELS } from "@/constants/amenities";
import { PROJECT_STATUS_LABELS } from "@/constants/property";
import { PROPERTY_CATEGORY_LABELS } from "@/constants/site";
import { requestLocalEnquiry } from "@/lib/enquiry-events";
import { formatAreaSqft, formatInr, formatInrCrore, cn } from "@/lib/utils";
import type { Listing } from "@/types";

const PropertyScene = dynamic(
  () => import("@/components/3d/property-scene").then((module) => module.PropertyScene),
  { ssr: false },
);

type PreviewTab = "gallery" | "3d" | "details";

interface PropertyPreviewDialogProps {
  listing: Listing;
  open: boolean;
  initialTab?: PreviewTab;
  onOpenChange: (open: boolean) => void;
}

export function PropertyPreviewDialog({
  listing,
  open,
  initialTab = "gallery",
  onOpenChange,
}: PropertyPreviewDialogProps) {
  const [tab, setTab] = useState<PreviewTab>(initialTab);
  const [imageIndex, setImageIndex] = useState(0);
  const [night, setNight] = useState(false);

  const gallery = listing.gallery.length > 0 ? listing.gallery : [listing.image];
  const isVilla =
    listing.category === "premium-villa" ||
    listing.category === "gated-community" ||
    listing.category === "residential-plot";

  const nextImage = () => setImageIndex((index) => (index + 1) % gallery.length);
  const previousImage = () =>
    setImageIndex((index) => (index - 1 + gallery.length) % gallery.length);

  const tabs: { id: PreviewTab; label: string }[] = [
    { id: "gallery", label: "Gallery" },
    { id: "3d", label: "3D view" },
    { id: "details", label: "Details" },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl p-0">
        <div className="bg-midnight px-6 py-6 text-ivory sm:px-9 sm:py-8">
          <DialogHeader>
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-champagne">
              {PROPERTY_CATEGORY_LABELS[listing.category]} · {listing.location.locality}
            </p>
            <DialogTitle className="mt-3 font-display text-3xl leading-tight sm:text-4xl">
              {listing.title}
            </DialogTitle>
            <DialogDescription className="mt-2 text-sm text-ivory/60">
              Demonstration listing — fictional property and pricing.
            </DialogDescription>
          </DialogHeader>

          <div role="tablist" aria-label="Property preview" className="mt-7 flex flex-wrap gap-2">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                aria-controls={`preview-panel-${item.id}`}
                id={`preview-tab-${item.id}`}
                onClick={() => setTab(item.id)}
                className={cn(
                  "h-10 border px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] transition-colors",
                  tab === item.id
                    ? "border-champagne bg-champagne text-midnight"
                    : "border-white/20 text-ivory/70 hover:border-champagne hover:text-champagne",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 sm:p-9">
          <div
            role="tabpanel"
            id="preview-panel-gallery"
            aria-labelledby="preview-tab-gallery"
            hidden={tab !== "gallery"}
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-charcoal">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={gallery[imageIndex].src + imageIndex}
                  className="absolute inset-0"
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                >
                  <Image
                    src={gallery[imageIndex].src}
                    alt={gallery[imageIndex].alt}
                    fill
                    sizes="(min-width: 1024px) 80vw, 100vw"
                    className="object-cover"
                  />
                </motion.div>
              </AnimatePresence>
              {gallery.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={previousImage}
                    aria-label="Previous property image"
                    className="absolute left-4 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center bg-midnight/80 text-ivory transition-colors hover:bg-champagne hover:text-midnight"
                  >
                    <ChevronLeft aria-hidden="true" className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={nextImage}
                    aria-label="Next property image"
                    className="absolute right-4 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center bg-midnight/80 text-ivory transition-colors hover:bg-champagne hover:text-midnight"
                  >
                    <ChevronRight aria-hidden="true" className="h-5 w-5" />
                  </button>
                  <p className="absolute bottom-4 right-4 bg-midnight/80 px-3 py-2 font-sans text-[10px] tracking-[0.2em] text-ivory">
                    {imageIndex + 1} / {gallery.length}
                  </p>
                </>
              ) : null}
            </div>
            <p className="mt-4 text-xs leading-6 text-charcoal/60">
              Demonstration photography is illustrative and does not depict the
              fictional property at an actual address.
            </p>
          </div>

          <div
            role="tabpanel"
            id="preview-panel-3d"
            aria-labelledby="preview-tab-3d"
            hidden={tab !== "3d"}
          >
            <div className="relative h-[56vh] min-h-[380px] bg-midnight">
              {tab === "3d" ? (
                <PropertyScene
                  towers={isVilla ? VILLA_PREVIEW_TOWERS : PROPERTY_PREVIEW_TOWERS}
                  night={night}
                />
              ) : null}
              <button
                type="button"
                onClick={() => setNight((value) => !value)}
                aria-pressed={night}
                className="absolute bottom-4 right-4 z-10 inline-flex h-11 items-center gap-2 border border-white/20 bg-midnight/75 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory backdrop-blur-md hover:border-champagne hover:text-champagne"
              >
                {night ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {night ? "Day" : "Night"}
              </button>
            </div>
            <p className="mt-4 text-xs leading-6 text-charcoal/60">
              Procedural architectural preview. Drag to rotate, scroll or pinch to
              zoom. This is not a survey, floor plan or actual view from the
              fictional property.
            </p>
          </div>

          <div
            role="tabpanel"
            id="preview-panel-details"
            aria-labelledby="preview-tab-details"
            hidden={tab !== "details"}
          >
            <p className="max-w-3xl text-base leading-8 text-charcoal/75">
              {listing.description}
            </p>
            <dl className="mt-8 grid gap-5 border-y border-midnight/15 py-6 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="font-sans text-[9px] uppercase tracking-[0.24em] text-stone">
                  Indicative price
                </dt>
                <dd className="mt-2 font-display text-2xl text-midnight">
                  {formatInrCrore(listing.priceInr)}
                </dd>
              </div>
              <div>
                <dt className="font-sans text-[9px] uppercase tracking-[0.24em] text-stone">
                  Built-up area
                </dt>
                <dd className="mt-2 font-display text-2xl text-midnight">
                  {formatAreaSqft(listing.areaSqft)}
                </dd>
              </div>
              <div>
                <dt className="font-sans text-[9px] uppercase tracking-[0.24em] text-stone">
                  Configuration
                </dt>
                <dd className="mt-2 font-display text-2xl text-midnight">
                  {listing.bedrooms ? `${listing.bedrooms} BHK` : "Land / Office"}
                </dd>
              </div>
              <div>
                <dt className="font-sans text-[9px] uppercase tracking-[0.24em] text-stone">
                  Possession
                </dt>
                <dd className="mt-2 font-display text-2xl text-midnight">
                  {listing.possessionLabel}
                </dd>
              </div>
            </dl>
            <div className="mt-8 grid gap-10 md:grid-cols-2">
              <div>
                <h3 className="font-display text-2xl text-midnight">Residence highlights</h3>
                <ul className="mt-5 space-y-3">
                  {listing.features.map((feature) => (
                    <li
                      key={feature}
                      className="border-b border-midnight/10 pb-3 text-sm text-charcoal/75"
                    >
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-display text-2xl text-midnight">Amenities</h3>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {listing.amenities.map((amenity) => (
                    <li
                      key={amenity}
                      className="border border-midnight/15 px-3 py-2 font-sans text-[10px] uppercase tracking-[0.16em] text-charcoal/70"
                    >
                      {AMENITY_LABELS[amenity]}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-9 flex flex-col gap-5 border-t border-midnight/15 pt-7 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-sans text-xl tracking-wide text-midnight">
                {formatInr(listing.priceInr)}
              </p>
              <p className="mt-1 text-xs text-stone">
                {PROJECT_STATUS_LABELS[listing.constructionStatus]} · {listing.possessionLabel}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                type="button"
                variant="dark"
                onClick={() => {
                  onOpenChange(false);
                  requestLocalEnquiry({
                    listingId: listing.id,
                    mode: "enquiry",
                    message: `I am interested in ${listing.title} (${listing.id}). Please help me understand the fictional residence and local demonstration.`,
                  });
                }}
              >
                <CalendarDays aria-hidden="true" className="h-4 w-4" />
                Enquire locally
              </Button>
              <Button type="button" variant="outline" onClick={() => setTab("3d")}>
                <Box aria-hidden="true" className="h-4 w-4" />
                Explore in 3D
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default PropertyPreviewDialog;