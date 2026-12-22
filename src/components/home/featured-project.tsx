"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Box,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { Reveal } from "@/components/animations/reveal";
import { Container, SectionHeading } from "@/components/layout/container";
import { useVisibleWebGL } from "@/hooks/use-visible-webgl";
import type { ProjectSceneHandle } from "@/components/3d/project-scene";
import {
  FloorPlanDialog,
  InteriorDialog,
} from "@/components/home/unit-dialogs";
import { Button } from "@/components/ui/button";
import { usePrefersReducedMotion } from "@/hooks/use-reduced-motion";
import {
  getFloorsForTower,
  getProjectById,
  getRoomsForUnit,
  getTowersForProject,
  getUnitsForFloor,
} from "@/data";
import { requestLocalEnquiry } from "@/lib/enquiry-events";
import { formatAreaSqft, formatInr, cn } from "@/lib/utils";
import type { UnitStatus } from "@/types";

const ProjectScene = dynamic(() => import("@/components/3d/project-scene"), {
  ssr: false,
});

const PROJECT_ID = "project-aurum-sky";

const STATUS_STYLES: Record<UnitStatus, string> = {
  available: "border-champagne/50 bg-champagne/10 text-midnight",
  reserved: "border-stone/50 bg-stone/10 text-charcoal",
  sold: "border-midnight/15 bg-midnight/5 text-stone line-through",
  unavailable: "border-midnight/10 bg-midnight/5 text-stone",
};

export function FeaturedProject() {
  const project = getProjectById(PROJECT_ID);
  const towers = useMemo(() => getTowersForProject(PROJECT_ID), []);
  const [towerId, setTowerId] = useState(towers[0]?.id ?? "");
  const floors = useMemo(() => getFloorsForTower(towerId), [towerId]);
  const [floorId, setFloorId] = useState(floors[0]?.id ?? "");
  const [unitId, setUnitId] = useState("");
  const [night, setNight] = useState(false);
  const [userPaused, setUserPaused] = useState<boolean | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [interiorOpen, setInteriorOpen] = useState(false);
  const [floorPlanOpen, setFloorPlanOpen] = useState(false);
  const sceneRef = useRef<ProjectSceneHandle>(null);
  const reducedMotion = usePrefersReducedMotion();
  const { ref, active, webgl } = useVisibleWebGL();

  const paused = userPaused ?? reducedMotion;
  const activeFloorId = floors.some((floor) => floor.id === floorId)
    ? floorId
    : (floors[0]?.id ?? "");
  const units = useMemo(() => getUnitsForFloor(activeFloorId), [activeFloorId]);
  const activeUnitId = units.some((unit) => unit.id === unitId)
    ? unitId
    : (units[0]?.id ?? "");

  const selectedTower = towers.find((tower) => tower.id === towerId);
  const selectedFloor = floors.find((floor) => floor.id === activeFloorId);
  const selectedUnit = units.find((unit) => unit.id === activeUnitId) ?? units[0];
  const rooms = selectedUnit ? getRoomsForUnit(selectedUnit.id) : [];

  const floorUnits = units.map((unit, index) => ({
    id: unit.id,
    unitNumber: unit.unitNumber,
    status: unit.status,
    index,
    count: units.length,
  }));

  const selectTower = (nextTowerId: string) => {
    setTowerId(nextTowerId);
    const nextFloors = getFloorsForTower(nextTowerId);
    const nextFloor = nextFloors[0];
    setFloorId(nextFloor?.id ?? "");
    const nextUnits = nextFloor ? getUnitsForFloor(nextFloor.id) : [];
    setUnitId(nextUnits[0]?.id ?? "");
  };

  const selectFloor = (nextFloorId: string) => {
    setFloorId(nextFloorId);
    const nextUnits = getUnitsForFloor(nextFloorId);
    setUnitId(nextUnits[0]?.id ?? "");
  };

  if (!project) return null;

  return (
    <section
      id="project-3d"
      className="scroll-mt-20 bg-midnight py-24 text-ivory sm:py-32"
    >
      <Container>
        <Reveal>
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              tone="light"
              eyebrow="Featured 3D project"
              title="The Aurum Sky Residences."
              description="Rotate the fictional twin-tower development, select a tower and floor, then explore availability, pricing, interiors and concept floor plans."
            />
            <div className="max-w-xs">
              <p className="border-l-2 border-champagne pl-5 text-xs leading-6 text-ivory/55">
                Concept architecture and sample availability. Nothing here is a
                booking, reservation or offer.
              </p>
              <Button asChild className="mt-6">
                <Link href="/explore-3d?tower=A&floor=12&unit=A-12-03">
                  Open Sky Gardens explorer
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </Reveal>

        <div className="mt-12 flex flex-wrap gap-2" aria-label="Select a tower">
          {towers.map((tower) => (
            <button
              key={tower.id}
              type="button"
              onClick={() => selectTower(tower.id)}
              aria-pressed={towerId === tower.id}
              className={cn(
                "h-12 border px-6 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] transition-colors",
                towerId === tower.id
                  ? "border-champagne bg-champagne text-midnight"
                  : "border-white/20 text-ivory/70 hover:border-champagne hover:text-champagne",
              )}
            >
              {tower.name}
            </button>
          ))}
          <span className="ml-auto hidden items-center font-sans text-[10px] uppercase tracking-[0.22em] text-stone sm:inline-flex">
            {selectedTower?.totalFloors} floors · Sample release floors 11–12
          </span>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div ref={ref} className="relative min-h-[520px] overflow-hidden border border-white/12 bg-[#111] lg:col-span-7 lg:min-h-[650px]">
            <Image
              src={project.image.src}
              alt={project.image.alt}
              fill
              sizes="(min-width: 1024px) 58vw, 100vw"
              className={cn(
                "object-cover transition-opacity duration-700",
                webgl === true && sceneReady ? "opacity-0" : "opacity-60",
              )}
            />
            {webgl === true ? (
              <div
                onWheelCapture={(event) => {
                  if (!event.shiftKey) event.stopPropagation();
                }}
                className={cn(
                  "absolute inset-0 transition-opacity duration-700",
                  sceneReady ? "opacity-100" : "opacity-0",
                )}
              >
                <ProjectScene
                  active={active}
                  ref={sceneRef}
                  night={night}
                  paused={paused}
                  selectedTowerId={towerId}
                  selectedFloorIndex={
                    selectedFloor ? selectedFloor.level - 1 : null
                  }
                  selectedUnitId={selectedUnit?.id ?? null}
                  floorUnits={floorUnits}
                  onTowerSelect={selectTower}
                  onFloorSelect={(nextTowerId, floorIndex) => {
                    if (nextTowerId !== towerId) setTowerId(nextTowerId);
                    const nextFloor = getFloorsForTower(nextTowerId).find(
                      (floor) => floor.level === floorIndex + 1,
                    );
                    if (nextFloor) selectFloor(nextFloor.id);
                  }}
                  onUnitSelect={setUnitId}
                  onReady={() => setSceneReady(true)}
                />
              </div>
            ) : null}

            {webgl === null || (webgl === true && !sceneReady) ? (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-midnight/35">
                <div className="text-center">
                  <p className="font-sans text-[10px] uppercase tracking-[0.3em] text-champagne">
                    Preparing tower model
                  </p>
                  <div className="mx-auto mt-4 h-px w-40 overflow-hidden bg-white/20">
                    <div className="elevora-loading-line h-full w-full bg-champagne" />
                  </div>
                </div>
              </div>
            ) : null}

            {webgl === false ? (
              <div
                role="status"
                className="absolute left-5 top-5 max-w-sm border border-white/15 bg-midnight/80 px-5 py-4 backdrop-blur-md"
              >
                <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-champagne">
                  Static project preview
                </p>
                <p className="mt-2 text-xs leading-6 text-ivory/65">
                  WebGL is unavailable. Tower, floor and apartment selection
                  remains fully functional below.
                </p>
              </div>
            ) : null}

            <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center gap-2 bg-gradient-to-t from-midnight/95 to-transparent p-4 pt-12 sm:p-5">
              <button
                type="button"
                onClick={() => sceneRef.current?.zoomIn()}
                disabled={webgl !== true}
                className="inline-flex h-11 w-11 items-center justify-center border border-white/20 bg-midnight/70 text-ivory transition-colors hover:border-champagne hover:text-champagne disabled:opacity-40"
                aria-label="Zoom in on the 3D project"
              >
                <ZoomIn aria-hidden="true" className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => sceneRef.current?.zoomOut()}
                disabled={webgl !== true}
                className="inline-flex h-11 w-11 items-center justify-center border border-white/20 bg-midnight/70 text-ivory transition-colors hover:border-champagne hover:text-champagne disabled:opacity-40"
                aria-label="Zoom out of the 3D project"
              >
                <ZoomOut aria-hidden="true" className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => sceneRef.current?.reset()}
                disabled={webgl !== true}
                className="inline-flex h-11 w-11 items-center justify-center border border-white/20 bg-midnight/70 text-ivory transition-colors hover:border-champagne hover:text-champagne disabled:opacity-40"
                aria-label="Reset 3D project camera"
              >
                <RotateCcw aria-hidden="true" className="h-4 w-4" />
              </button>
              <span className="mx-1 hidden h-6 w-px bg-white/15 sm:block" />
              <button
                type="button"
                onClick={() => setUserPaused(!paused)}
                aria-pressed={paused}
                className="inline-flex h-11 items-center gap-2 border border-white/20 bg-midnight/70 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory transition-colors hover:border-champagne hover:text-champagne"
              >
                {paused ? (
                  <Play aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <Pause aria-hidden="true" className="h-4 w-4" />
                )}
                {paused ? "Auto rotate" : "Pause rotation"}
              </button>
              <button
                type="button"
                onClick={() => setNight((value) => !value)}
                aria-pressed={night}
                className="inline-flex h-11 items-center gap-2 border border-white/20 bg-midnight/70 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory transition-colors hover:border-champagne hover:text-champagne"
              >
                {night ? (
                  <Sun aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <Moon aria-hidden="true" className="h-4 w-4" />
                )}
                {night ? "Day" : "Night"}
              </button>
              <p className="ml-auto hidden font-sans text-[9px] uppercase tracking-[0.22em] text-ivory/50 xl:block">
                Drag to rotate · Shift + scroll to zoom
              </p>
            </div>
          </div>

          <div className="border border-white/12 bg-white/[0.035] p-6 sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-3xl">Select a floor</h3>
                <span className="font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                  {selectedTower?.name}
                </span>
              </div>
              <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Floors">
                {floors.map((floor) => (
                  <button
                    key={floor.id}
                    type="button"
                    onClick={() => selectFloor(floor.id)}
                    aria-pressed={activeFloorId === floor.id}
                    className={cn(
                      "relative h-12 min-w-11 flex-1 border font-sans text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors",
                      activeFloorId === floor.id
                        ? "border-champagne text-midnight"
                        : "border-white/20 text-ivory/70 hover:border-champagne hover:text-champagne",
                    )}
                  >
                    {activeFloorId === floor.id ? (
                      <motion.span
                        layoutId="selected-floor"
                        className="absolute inset-0 bg-champagne"
                        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      />
                    ) : null}
                    <span className="relative z-10">{floor.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-3xl">Residences</h3>
                <span className="font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                  {units.length} on this floor
                </span>
              </div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={floorId}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.3 }}
                  className="mt-5 grid gap-3"
                >
                  {units.map((unit) => (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => setUnitId(unit.id)}
                      aria-pressed={activeUnitId === unit.id}
                      className={cn(
                        "border p-4 text-left transition-colors",
                        activeUnitId === unit.id
                          ? "border-champagne bg-champagne/10"
                          : "border-white/12 hover:border-champagne/55",
                      )}
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span>
                          <span className="block font-display text-2xl text-ivory">
                            Unit {unit.unitNumber}
                          </span>
                          <span className="mt-1 block text-xs text-ivory/55">
                            {unit.bedrooms} BHK · {formatAreaSqft(unit.areaSqft)}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "border px-2.5 py-1.5 font-sans text-[8px] font-semibold uppercase tracking-[0.18em]",
                            STATUS_STYLES[unit.status],
                          )}
                        >
                          {unit.status}
                        </span>
                      </span>
                      <span className="mt-3 block font-sans text-sm text-champagne">
                        {formatInr(unit.priceInr)}
                      </span>
                    </button>
                  ))}
                </motion.div>
              </AnimatePresence>
            </div>

            {selectedUnit ? (
              <div className="mt-8 border-t border-white/12 pt-7">
                <p className="font-sans text-[9px] uppercase tracking-[0.24em] text-stone">
                  Selected residence
                </p>
                <div className="mt-3 flex items-end justify-between gap-4">
                  <div>
                    <p className="font-display text-3xl text-ivory">
                      Unit {selectedUnit.unitNumber}
                    </p>
                    <p className="mt-1 text-xs text-ivory/55">
                      {selectedUnit.bedrooms} BHK · {selectedUnit.bathrooms} Bath · {formatAreaSqft(selectedUnit.areaSqft)}
                    </p>
                  </div>
                  <p className="font-sans text-base text-champagne">
                    {formatInr(selectedUnit.priceInr)}
                  </p>
                </div>
                <div className="mt-6 grid gap-2 sm:grid-cols-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setInteriorOpen(true)}
                  >
                    <Box aria-hidden="true" className="h-4 w-4" />
                    Explore interiors
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setFloorPlanOpen(true)}
                  >
                    <ChevronRight aria-hidden="true" className="h-4 w-4" />
                    Floor plan
                  </Button>
                </div>
                <Button
                  type="button"
                  className="mt-3 w-full"
                  onClick={() =>
                    requestLocalEnquiry({
                      listingId: selectedUnit.listingId,
                      mode: "visit",
                      message: `I would like to schedule a demonstration site visit for ${project.name}, ${selectedTower?.name}, ${selectedFloor?.label}, Unit ${selectedUnit.unitNumber}. Sample price: ${formatInr(selectedUnit.priceInr)}.`,
                    })
                  }
                >
                  <CalendarDays aria-hidden="true" className="h-4 w-4" />
                  Schedule a site visit
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </Container>

      {selectedUnit ? (
        <>
          <InteriorDialog
            unit={selectedUnit}
            rooms={rooms}
            open={interiorOpen}
            onOpenChange={setInteriorOpen}
          />
          <FloorPlanDialog
            unit={selectedUnit}
            rooms={rooms}
            open={floorPlanOpen}
            onOpenChange={setFloorPlanOpen}
          />
        </>
      ) : null}
    </section>
  );
}

export default FeaturedProject;