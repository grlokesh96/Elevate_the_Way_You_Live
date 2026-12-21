"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Bath,
  BedDouble,
  CalendarDays,
  Compass,
  Layers3,
  MapPin,
  Play,
  Maximize2,
  Ruler,
} from "lucide-react";
import { useState } from "react";

import {
  FloorPlanDialog,
  InteriorDialog,
} from "@/components/home/unit-dialogs";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import {
  AVAILABILITY_COLORS,
  AVAILABILITY_DESCRIPTIONS,
  AVAILABILITY_LABELS,
  canScheduleVisit,
  getInventoryRooms,
  getTowerByCode,
} from "@/data/inventory";
import { resolveFloorPlanIdForInventoryUnit } from "@/data/floor-plans";
import { getFloorPlanLink } from "@/lib/floor-plan-context";
import { getVirtualTourLink } from "@/lib/virtual-tour-links";
import { formatAreaSqft, formatInr, cn } from "@/lib/utils";
import type { InventoryUnit } from "@/types";

export function ScheduleVisitDialog({
  unit,
  open,
  onOpenChange,
}: {
  unit: InventoryUnit;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const tower = getTowerByCode(unit.towerCode);
  const contextLabel = `Elevora Sky Gardens · ${tower.name} · Floor ${unit.floorNumber} · Unit ${unit.id}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <div className="bg-midnight px-6 py-7 text-ivory sm:px-9">
          <DialogHeader>
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-champagne">
              Schedule a demonstration visit
            </p>
            <DialogTitle className="mt-3 font-display text-4xl">
              Unit {unit.id}
            </DialogTitle>
            <DialogDescription className="mt-2 text-sm text-ivory/60">
              {tower.name} · Floor {unit.floorNumber} · {unit.configuration} · {formatInr(unit.priceInr)}
            </DialogDescription>
          </DialogHeader>
        </div>
        <div className="p-6 sm:p-9">
          <EnquiryForm
            initialMode="visit"
            initialListingId={unit.id}
            initialMessage={`I would like to schedule a demonstration visit for ${contextLabel}. Please save a preferred date locally.`}
            contextOption={{ value: unit.id, label: contextLabel }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ExplorerUnitPanel({
  unit,
  onScheduleVisit,
}: {
  unit: InventoryUnit | null;
  onScheduleVisit: (unit: InventoryUnit) => void;
}) {
  const [interiorOpen, setInteriorOpen] = useState(false);
  const [floorPlanOpen, setFloorPlanOpen] = useState(false);

  if (!unit) {
    return (
      <section
        aria-label="Selected apartment details"
        className="border border-white/12 bg-white/[0.035] p-7 sm:p-9"
      >
        <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-champagne">
          Apartment details
        </p>
        <h2 className="mt-4 font-display text-4xl text-ivory">
          Select a residence in 3D or from the list.
        </h2>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-ivory/55">
          The selected apartment, the accessible list and the URL stay in sync.
          Choose any coloured apartment on the selected floor to see its
          configuration, areas, facing, price and availability.
        </p>
      </section>
    );
  }

  const tower = getTowerByCode(unit.towerCode);
  const rooms = getInventoryRooms(unit.id);
  const available = canScheduleVisit(unit);

  return (
    <section
      aria-label={`Apartment details for ${unit.id}`}
      className="border border-white/12 bg-white/[0.035]"
      data-selected-unit={unit.id}
    >
      <div className="grid lg:grid-cols-12">
        <div className="relative min-h-[280px] lg:col-span-4">
          <Image
            src={unit.interiorImage.src}
            alt={unit.interiorImage.alt}
            fill
            sizes="(min-width: 1024px) 33vw, 100vw"
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-midnight/80 via-transparent to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 p-6 text-ivory">
            <p className="font-sans text-[9px] uppercase tracking-[0.26em] text-champagne">
              {tower.name}
            </p>
            <p className="mt-2 font-display text-4xl">{unit.id}</p>
            <p className="mt-1 text-xs text-ivory/65">
              Floor {unit.floorNumber} · {unit.configuration}
            </p>
          </div>
        </div>

        <div className="p-6 sm:p-8 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-stone">
                Selected apartment
              </p>
              <h2 className="mt-3 font-display text-4xl text-ivory sm:text-5xl">
                Unit {unit.unitNumber}
              </h2>
              <p className="mt-2 flex items-center gap-2 text-sm text-ivory/60">
                <MapPin aria-hidden="true" className="h-4 w-4 text-champagne" />
                {tower.name} · Floor {unit.floorNumber}
              </p>
            </div>
            <span
              className={cn(
                "inline-flex items-center gap-2 border px-4 py-2 font-sans text-[10px] font-semibold uppercase tracking-[0.2em]",
                unit.status === "available"
                  ? "border-[#5f9f72]/60 bg-[#5f9f72]/10 text-[#8fc49d]"
                  : unit.status === "sold"
                    ? "border-[#b05252]/60 bg-[#b05252]/10 text-[#d88d87]"
                    : unit.status === "reserved"
                      ? "border-[#d39a45]/60 bg-[#d39a45]/10 text-[#e3ba7a]"
                      : "border-white/15 bg-white/5 text-stone",
              )}
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: AVAILABILITY_COLORS[unit.status] }}
              />
              {AVAILABILITY_LABELS[unit.status]}
            </span>
          </div>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-ivory/55">
            {AVAILABILITY_DESCRIPTIONS[unit.status]} This is deterministic
            demonstration inventory, not a live sales system.
          </p>

          <dl className="mt-7 grid gap-5 border-y border-white/12 py-6 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="flex items-center gap-2 font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                <BedDouble aria-hidden="true" className="h-3.5 w-3.5" />
                Configuration
              </dt>
              <dd className="mt-2 font-display text-2xl text-ivory">
                {unit.configuration}
              </dd>
              <dd className="mt-1 text-xs text-ivory/50">
                {unit.bedrooms} Bed · {unit.bathrooms} Bath
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                <Ruler aria-hidden="true" className="h-3.5 w-3.5" />
                Carpet area
              </dt>
              <dd className="mt-2 font-display text-2xl text-ivory">
                {formatAreaSqft(unit.carpetAreaSqft)}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                <Maximize2 aria-hidden="true" className="h-3.5 w-3.5" />
                Built-up area
              </dt>
              <dd className="mt-2 font-display text-2xl text-ivory">
                {formatAreaSqft(unit.builtUpAreaSqft)}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                <Compass aria-hidden="true" className="h-3.5 w-3.5" />
                Facing direction
              </dt>
              <dd className="mt-2 font-display text-2xl text-ivory">
                {unit.facing}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                <Layers3 aria-hidden="true" className="h-3.5 w-3.5" />
                Floor number
              </dt>
              <dd className="mt-2 font-display text-2xl text-ivory">
                {unit.floorNumber} / 20
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                <Bath aria-hidden="true" className="h-3.5 w-3.5" />
                Indicative price
              </dt>
              <dd className="mt-2 font-display text-2xl text-champagne">
                {formatInr(unit.priceInr)}
              </dd>
            </div>
          </dl>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button
              type="button"
              variant="outline"
              onClick={() => setInteriorOpen(true)}
            >
              <Maximize2 aria-hidden="true" className="h-4 w-4" />
              Interior preview
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setFloorPlanOpen(true)}
            >
              <Layers3 aria-hidden="true" className="h-4 w-4" />
              Floor plan
            </Button>
            <Button asChild variant="outline">
              <Link
                href={getFloorPlanLink({
                  unitId: unit.id,
                  layoutId: resolveFloorPlanIdForInventoryUnit(
                    unit.sequence,
                    unit.configuration,
                  ),
                  tower: unit.towerCode,
                  floor: unit.floorNumber,
                })}
              >
                <Layers3 aria-hidden="true" className="h-4 w-4" />
                Interactive plan
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link
                href={getVirtualTourLink({
                  unitId: unit.id,
                  layoutId: resolveFloorPlanIdForInventoryUnit(
                    unit.sequence,
                    unit.configuration,
                  ),
                  tower: unit.towerCode,
                  floor: unit.floorNumber,
                })}
              >
                <Play aria-hidden="true" className="h-4 w-4" />
                Virtual tour
              </Link>
            </Button>
            <Dialog>
              <DialogTrigger asChild>
                <Button type="button" variant="outline">
                  <Compass aria-hidden="true" className="h-4 w-4" />
                  Unit facts
                </Button>
              </DialogTrigger>
              <DialogContent>
                <div className="bg-midnight px-6 py-7 text-ivory sm:px-9">
                  <DialogHeader>
                    <DialogTitle className="font-display text-4xl">
                      Unit {unit.id}
                    </DialogTitle>
                    <DialogDescription className="mt-2 text-sm text-ivory/60">
                      Deterministic demonstration inventory. ID, price and
                      availability remain stable across reloads.
                    </DialogDescription>
                  </DialogHeader>
                </div>
                <dl className="grid gap-5 p-6 text-sm sm:grid-cols-2 sm:p-9">
                  <div>
                    <dt className="text-stone">Stable unit ID</dt>
                    <dd className="mt-1 font-mono text-midnight">{unit.id}</dd>
                  </div>
                  <div>
                    <dt className="text-stone">Tower ID</dt>
                    <dd className="mt-1 font-mono text-midnight">{unit.towerId}</dd>
                  </div>
                  <div>
                    <dt className="text-stone">Floor ID</dt>
                    <dd className="mt-1 font-mono text-midnight">{unit.floorId}</dd>
                  </div>
                  <div>
                    <dt className="text-stone">Project ID</dt>
                    <dd className="mt-1 font-mono text-midnight">{unit.projectId}</dd>
                  </div>
                </dl>
              </DialogContent>
            </Dialog>
            <Button
              type="button"
              onClick={() => onScheduleVisit(unit)}
              disabled={!available}
              title={
                available
                  ? "Schedule a demonstration visit"
                  : `${AVAILABILITY_LABELS[unit.status]} residences cannot be reserved`
              }
            >
              <CalendarDays aria-hidden="true" className="h-4 w-4" />
              {available ? "Schedule Visit" : `${AVAILABILITY_LABELS[unit.status]} — cannot reserve`}
            </Button>
          </div>
          {!available ? (
            <p role="status" className="mt-4 text-xs leading-6 text-ivory/50">
              {AVAILABILITY_LABELS[unit.status]} residences cannot be reserved
              in this demonstration. Select an available residence to request a
              local site-visit receipt.
            </p>
          ) : null}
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
    </section>
  );
}

export default ExplorerUnitPanel;
