"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { Box, Layers3, Moon, Play, Sun } from "lucide-react";
import { useState } from "react";

import {
  PROPERTY_PREVIEW_TOWERS,
  VILLA_PREVIEW_TOWERS,
} from "@/components/3d/building-specs";
import { useVisibleWebGL } from "@/hooks/use-visible-webgl";
import {
  FloorPlanDialog,
  InteriorDialog,
} from "@/components/home/unit-dialogs";
import { Button } from "@/components/ui/button";
import { resolveFloorPlanIdForListing } from "@/data/floor-plans";

import { getFloorPlanLink } from "@/lib/floor-plan-context";
import { getVirtualTourLink } from "@/lib/virtual-tour-links";
import type { Listing, ListingDetail, Room, Unit } from "@/types";

const PropertyScene = dynamic(
  () =>
    import("@/components/3d/property-scene").then(
      (module) => module.PropertyScene,
    ),
  { ssr: false },
);

export function PropertyExperiences({
  listing,
  detail,
  unit,
  rooms,
}: {
  listing: Listing;
  detail: ListingDetail;
  unit: Unit;
  rooms: Room[];
}) {
  const { ref, webgl } = useVisibleWebGL();
  const [night, setNight] = useState(false);
  const [interiorOpen, setInteriorOpen] = useState(false);
  const [floorPlanOpen, setFloorPlanOpen] = useState(false);

  const isVilla =
    listing.category === "premium-villa" ||
    listing.category === "gated-community";

  return (
    <div className="border border-midnight/15 bg-white">
      <div className="grid lg:grid-cols-12">
        <div
          ref={ref}
          className="relative min-h-[420px] bg-midnight lg:col-span-7"
        >
          {detail.supports3d && webgl === true ? (
            <PropertyScene
              poster={listing.image.src}
              towers={isVilla ? VILLA_PREVIEW_TOWERS : PROPERTY_PREVIEW_TOWERS}
              night={night}
            />
          ) : (
            <Image
              src={listing.image.src}
              alt={listing.image.alt}
              fill
              sizes="(min-width: 1024px) 60vw, 100vw"
              className="object-cover"
            />
          )}

          {detail.supports3d && webgl === false ? (
            <div
              role="status"
              className="absolute left-5 top-5 max-w-sm border border-white/15 bg-midnight/85 px-5 py-4 backdrop-blur-md"
            >
              <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-champagne">
                Static 3D preview
              </p>
              <p className="mt-2 text-xs leading-6 text-ivory/65">
                WebGL is unavailable, so a local architectural image is shown.
                Interior and floor-plan controls remain available.
              </p>
            </div>
          ) : null}

          {detail.supports3d ? (
            <button
              type="button"
              onClick={() => setNight((value) => !value)}
              aria-pressed={night}
              className="absolute bottom-5 right-5 inline-flex h-11 items-center gap-2 border border-white/20 bg-midnight/75 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory backdrop-blur-md transition-colors hover:border-champagne hover:text-champagne"
            >
              {night ? (
                <Sun aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Moon aria-hidden="true" className="h-4 w-4" />
              )}
              {night ? "Day" : "Night"}
            </button>
          ) : null}
        </div>

        <div className="flex flex-col p-6 sm:p-9 lg:col-span-5">
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-stone">
            Spatial preview
          </p>
          <h3 className="mt-3 font-display text-3xl text-midnight sm:text-4xl">
            {detail.supports3d
              ? "Explore the architecture in 3D."
              : "A guided visual reading."}
          </h3>
          <p className="mt-4 text-sm leading-7 text-charcoal/65">
            {detail.supports3d
              ? "A procedural architectural model with drag-to-rotate and scroll-to-zoom controls. It is an illustrative interpretation, not a survey or exact model."
              : "This category uses a visual walkthrough and concept plan instead of a 3D model. Every view remains available without WebGL."}
          </p>
          <div className="mt-7 space-y-3">
            <Button
              type="button"
              variant="dark"
              onClick={() => setInteriorOpen(true)}
              className="w-full"
            >
              <Play aria-hidden="true" className="h-4 w-4" />
              Virtual walkthrough
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setFloorPlanOpen(true)}
              className="w-full border-midnight/25 text-midnight hover:border-champagne hover:text-midnight"
            >
              <Layers3 aria-hidden="true" className="h-4 w-4" />
              Open floor plan
            </Button>
            <Button
              asChild
              variant="outline"
              className="w-full border-midnight/25 text-midnight hover:border-champagne hover:text-midnight"
            >
              <Link
                href={getFloorPlanLink({
                  unitId: listing.id,
                  layoutId: resolveFloorPlanIdForListing(
                    listing.bedrooms,
                    listing.category,
                  ),
                })}
              >
                <Layers3 aria-hidden="true" className="h-4 w-4" />
                Interactive plan studio
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="w-full border-midnight/25 text-midnight hover:border-champagne hover:text-midnight"
            >
              <Link
                href={getVirtualTourLink({
                  unitId: listing.id,
                  layoutId: resolveFloorPlanIdForListing(
                    listing.bedrooms,
                    listing.category,
                  ),
                })}
              >
                <Play aria-hidden="true" className="h-4 w-4" />
                Virtual interior tour
              </Link>
            </Button>
            {detail.supports3d ? (
              <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-stone">
                <Box
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-champagne"
                />
                Procedural 3D · No external model download
              </p>
            ) : null}
          </div>
          <p className="mt-auto pt-7 text-xs leading-6 text-charcoal/55">
            The virtual walkthrough transitions room by room using local
            illustrative imagery. Dimensions are sample data, not construction
            drawings.
          </p>
        </div>
      </div>

      <InteriorDialog
        unit={unit}
        rooms={rooms}
        open={interiorOpen}
        onOpenChange={setInteriorOpen}
      />
      <FloorPlanDialog
        unit={unit}
        rooms={rooms}
        open={floorPlanOpen}
        onOpenChange={setFloorPlanOpen}
      />
    </div>
  );
}

export default PropertyExperiences;
