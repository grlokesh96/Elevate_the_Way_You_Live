"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo } from "react";
import {
  Box,
  Building2,
  CheckCircle2,
  Compass,
  Layers3,
  Maximize2,
  Play,
  Sofa,
  Square,
  WandSparkles,
} from "lucide-react";

import Link from "next/link";

import { Reveal } from "@/components/animations/reveal";
import { Container } from "@/components/layout/container";
import { detectWebGL } from "@/components/3d/webgl";
import {
  FloorPlan2D,
  RoomSelectionList,
} from "@/components/floor-plans/floor-plan-2d";
import { Button } from "@/components/ui/button";
import {
  demoFloorPlanLayouts,
} from "@/data/floor-plans";
import { useFloorPlanUrlSync } from "@/hooks/use-floor-plan-url-sync";
import { getVirtualTourLink } from "@/lib/virtual-tour-links";
import { useMounted, usePrefersReducedMotion } from "@/hooks/use-reduced-motion";
import {
  resolveFloorPlanContext,
  type FloorPlanContext,
} from "@/lib/floor-plan-context";
import { useFloorPlanStore } from "@/store/use-floor-plan-store";
import {
  getRoomAreaSqft,
  getRoomDimensionLabel,
  type FloorPlanLayoutId,
  type FloorPlanView,
} from "@/types/floor-plan";
import { formatAreaSqft, formatInr } from "@/lib/utils";

const FloorPlan3D = dynamic(() => import("@/components/3d/floor-plan-3d"), {
  ssr: false,
});

export function FloorPlanExplorer({
  initialContext,
  applyContextLayout,
}: {
  initialContext: FloorPlanContext;
  applyContextLayout: boolean;
}) {
  useFloorPlanUrlSync();

  const layoutId = useFloorPlanStore((state) => state.layoutId);
  const view = useFloorPlanStore((state) => state.view);
  const furnishing = useFloorPlanStore((state) => state.furnishing);
  const selectedRoomId = useFloorPlanStore((state) => state.selectedRoomId);
  const level = useFloorPlanStore((state) => state.level);
  const zoom = useFloorPlanStore((state) => state.zoom);
  const panX = useFloorPlanStore((state) => state.panX);
  const panY = useFloorPlanStore((state) => state.panY);
  const unitId = useFloorPlanStore((state) => state.unitId);
  const tower = useFloorPlanStore((state) => state.tower);
  const floor = useFloorPlanStore((state) => state.floor);
  const hydrated = useFloorPlanStore((state) => state.hydrated);

  const setLayout = useFloorPlanStore((state) => state.setLayout);
  const setView = useFloorPlanStore((state) => state.setView);
  const toggleFurnishing = useFloorPlanStore((state) => state.toggleFurnishing);
  const selectRoom = useFloorPlanStore((state) => state.selectRoom);
  const setLevel = useFloorPlanStore((state) => state.setLevel);
  const zoomIn = useFloorPlanStore((state) => state.zoomIn);
  const zoomOut = useFloorPlanStore((state) => state.zoomOut);
  const resetView = useFloorPlanStore((state) => state.resetView);
  const setPan = useFloorPlanStore((state) => state.setPan);
  const mounted = useMounted();
  const reducedMotion = usePrefersReducedMotion();
  const webgl = useMemo(() => (mounted ? detectWebGL() : null), [mounted]);

  useEffect(() => {
    const store = useFloorPlanStore.getState();
    store.hydrate({
      layoutId: applyContextLayout
        ? initialContext.layoutId
        : store.layoutId,
      unitId: initialContext.unitId,
      tower: initialContext.tower,
      floor: initialContext.floor,
    });
  }, [applyContextLayout, initialContext]);

  const plan = useMemo(
    () =>
      demoFloorPlanLayouts.find((item) => item.id === layoutId) ??
      demoFloorPlanLayouts[0],
    [layoutId],
  );

  const selectedRoom = plan.rooms.find((room) => room.id === selectedRoomId);
  const context = resolveFloorPlanContext(unitId, layoutId);

  const changeLayout = (nextLayout: FloorPlanLayoutId) => {
    setLayout(nextLayout);
  };

  const changeView = (nextView: FloorPlanView) => {
    if (nextView === "3d" && webgl === false) return;
    setView(nextView);
  };

  return (
    <main id="main-content" className="bg-ivory">
      <section className="bg-midnight pb-16 pt-36 text-ivory sm:pb-20 sm:pt-44">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.34em] text-champagne">
                Elevora · Interactive floor plans
              </p>
              <h1 className="mt-7 font-display text-[clamp(3.4rem,8vw,7rem)] leading-[0.96] [text-wrap:balance]">
                Space, seen from every angle.
              </h1>
              <p className="mt-8 max-w-2xl text-base leading-8 text-ivory/65 sm:text-lg">
                Six dimensioned layouts — 1 BHK, 2 BHK, 3 BHK, 4 BHK, duplex
                and penthouse. Switch between 2D and 3D, select rooms, toggle
                furnishing and keep the same room and dimensions in view.
              </p>
            </div>
            <div className="lg:col-span-4">
              <div className="border border-white/12 bg-white/[0.035] p-6">
                <p className="font-sans text-[9px] font-semibold uppercase tracking-[0.26em] text-stone">
                  Connected selection
                </p>
                <p className="mt-3 font-display text-2xl text-ivory">
                  {context.unitLabel}
                </p>
                {context.source !== "standalone" ? (
                  <p className="mt-2 text-xs leading-6 text-ivory/55">
                    {context.source === "inventory"
                      ? `Tower ${context.tower} · Floor ${context.floor} · Stable unit ${context.unitId}`
                      : `Listing ${context.unitId}`}
                    {context.priceInr
                      ? ` · ${formatInr(context.priceInr)}`
                      : ""}
                  </p>
                ) : (
                  <p className="mt-2 text-xs leading-6 text-ivory/55">
                    Standalone demonstration layout. Open a plan from a
                    property or Sky Gardens unit to connect it.
                  </p>
                )}
                <p className="mt-4 text-[10px] leading-5 text-ivory/40">
                  Layout, view, furnishing, level, selected room and zoom are
                  written to the URL. Reload to restore the same state.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="py-14 sm:py-18">
        <Container>
          <Reveal>
            <div className="flex flex-col gap-6 border border-midnight/15 bg-white p-5 sm:p-7 lg:flex-row lg:items-end lg:justify-between">
              <div className="grid flex-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label
                    htmlFor="floor-plan-layout"
                    className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-charcoal/70"
                  >
                    Layout
                  </label>
                  <select
                    id="floor-plan-layout"
                    value={layoutId}
                    onChange={(event) =>
                      changeLayout(event.target.value as FloorPlanLayoutId)
                    }
                    className="mt-2 h-12 w-full border border-midnight/20 bg-white px-4 font-sans text-sm text-midnight focus-visible:border-champagne focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne/40"
                  >
                    {demoFloorPlanLayouts.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.configuration} · {item.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-charcoal/70">
                    View
                  </p>
                  <div
                    className="mt-2 grid grid-cols-2 border border-midnight/20"
                    role="group"
                    aria-label="Floor plan view"
                  >
                    <button
                      type="button"
                      onClick={() => changeView("2d")}
                      aria-pressed={view === "2d"}
                      className={`inline-flex h-12 items-center justify-center gap-2 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors ${
                        view === "2d"
                          ? "bg-midnight text-ivory"
                          : "text-charcoal/70 hover:bg-midnight/5"
                      }`}
                    >
                      <Square aria-hidden="true" className="h-4 w-4" />
                      2D plan
                    </button>
                    <button
                      type="button"
                      onClick={() => changeView("3d")}
                      aria-pressed={view === "3d"}
                      disabled={webgl === false}
                      title={
                        webgl === false
                          ? "WebGL is unavailable; use the 2D plan"
                          : "Switch to 3D"
                      }
                      className={`inline-flex h-12 items-center justify-center gap-2 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors disabled:opacity-40 ${
                        view === "3d"
                          ? "bg-midnight text-ivory"
                          : "text-charcoal/70 hover:bg-midnight/5"
                      }`}
                    >
                      <Box aria-hidden="true" className="h-4 w-4" />
                      3D layout
                    </button>
                  </div>
                </div>

                <div>
                  <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-charcoal/70">
                    Furnishing
                  </p>
                  <button
                    type="button"
                    onClick={toggleFurnishing}
                    aria-pressed={furnishing === "furnished"}
                    className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 border border-midnight/20 bg-white px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-midnight transition-colors hover:border-champagne"
                  >
                    {furnishing === "furnished" ? (
                      <Sofa aria-hidden="true" className="h-4 w-4 text-champagne" />
                    ) : (
                      <WandSparkles
                        aria-hidden="true"
                        className="h-4 w-4 text-champagne"
                      />
                    )}
                    {furnishing === "furnished" ? "Furnished" : "Unfurnished"}
                  </button>
                </div>
              </div>

              {plan.levels === 2 ? (
                <div>
                  <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-charcoal/70">
                    Level
                  </p>
                  <div
                    className="mt-2 grid grid-cols-2 border border-midnight/20"
                    role="group"
                    aria-label="Floor level"
                  >
                    {([0, 1] as const).map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setLevel(item)}
                        aria-pressed={level === item}
                        className={`h-12 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors ${
                          level === item
                            ? "bg-midnight text-ivory"
                            : "text-charcoal/70 hover:bg-midnight/5"
                        }`}
                      >
                        Level {item + 1}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </Reveal>

          <div className="mt-8 flex flex-col gap-4 border border-midnight/15 bg-[#f1ece3] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-6">
              <div>
                <p className="font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                  Configuration
                </p>
                <p className="mt-1 font-display text-2xl text-midnight">
                  {plan.configuration}
                </p>
              </div>
              <div>
                <p className="font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                  Carpet area
                </p>
                <p className="mt-1 font-display text-2xl text-midnight">
                  {formatAreaSqft(plan.carpetAreaSqft)}
                </p>
              </div>
              <div>
                <p className="font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                  Built-up area
                </p>
                <p className="mt-1 font-display text-2xl text-midnight">
                  {formatAreaSqft(plan.builtUpAreaSqft)}
                </p>
              </div>
              <div>
                <p className="font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
                  Footprint
                </p>
                <p className="mt-1 font-display text-2xl text-midnight">
                  {plan.width} × {plan.depth} ft
                </p>
              </div>
            </div>
            <p className="max-w-sm text-xs leading-6 text-charcoal/55">
              {plan.description}
            </p>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              {view === "2d" || webgl !== true ? (
                <FloorPlan2D
                  plan={plan}
                  selectedRoomId={selectedRoomId}
                  level={level}
                  furnishing={furnishing}
                  zoom={zoom}
                  panX={panX}
                  panY={panY}
                  onSelectRoom={selectRoom}
                  onZoomIn={zoomIn}
                  onZoomOut={zoomOut}
                  onReset={resetView}
                  onPan={setPan}
                />
              ) : (
                <FloorPlan3D
                  plan={plan}
                  level={level}
                  selectedRoomId={selectedRoomId}
                  furnishing={furnishing}
                  onSelectRoom={selectRoom}
                />
              )}
              {webgl === false ? (
                <p
                  role="status"
                  className="mt-4 border border-midnight/15 bg-white px-5 py-4 text-xs leading-6 text-charcoal/65"
                >
                  WebGL is unavailable on this device, so the 3D view is
                  disabled. The 2D plan remains fully interactive and preserves
                  the same room selection and dimensions.
                </p>
              ) : null}
              {reducedMotion ? (
                <p className="mt-3 text-xs text-charcoal/55">
                  Reduced motion is enabled. Camera movement is limited and the
                  plan can be used without animation.
                </p>
              ) : null}
            </div>

            <div className="space-y-6 lg:col-span-4">
              <div className="border border-midnight/15 bg-white p-6 sm:p-7">
                <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-stone">
                  Selected room
                </p>
                {selectedRoom ? (
                  <>
                    <div className="mt-4 flex items-start justify-between gap-4">
                      <div>
                        <h2 className="font-display text-3xl text-midnight">
                          {selectedRoom.name}
                        </h2>
                        <p className="mt-2 text-xs text-charcoal/60">
                          Level {selectedRoom.level + 1} · {selectedRoom.type}
                        </p>
                      </div>
                      <CheckCircle2
                        aria-hidden="true"
                        className="h-6 w-6 shrink-0 text-champagne"
                      />
                    </div>
                    <dl className="mt-6 space-y-4 border-t border-midnight/12 pt-5 text-sm">
                      <div className="flex items-center justify-between gap-4">
                        <dt className="flex items-center gap-2 text-stone">
                          <Compass aria-hidden="true" className="h-4 w-4" />
                          Dimensions
                        </dt>
                        <dd className="text-midnight">
                          {getRoomDimensionLabel(selectedRoom)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <dt className="flex items-center gap-2 text-stone">
                          <Maximize2 aria-hidden="true" className="h-4 w-4" />
                          Room area
                        </dt>
                        <dd className="text-midnight">
                          {formatAreaSqft(getRoomAreaSqft(selectedRoom))}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <dt className="flex items-center gap-2 text-stone">
                          <Layers3 aria-hidden="true" className="h-4 w-4" />
                          Coordinates
                        </dt>
                        <dd className="font-mono text-xs text-midnight">
                          x {selectedRoom.rect.x} · z {selectedRoom.rect.z}
                        </dd>
                      </div>
                    </dl>
                    <p className="mt-5 text-xs leading-6 text-charcoal/55">
                      The same room rectangle drives the SVG in 2D and the
                      geometry in 3D. Its width, depth, area and coordinates
                      remain unchanged when you switch views or furnishing.
                    </p>
                  </>
                ) : (
                  <>
                    <h2 className="mt-4 font-display text-3xl text-midnight">
                      Select a room.
                    </h2>
                    <p className="mt-3 text-sm leading-7 text-charcoal/60">
                      Choose a room in the plan or from the accessible room list.
                      The selection is retained when switching between 2D, 3D
                      and furnished/unfurnished layouts.
                    </p>
                  </>
                )}
              </div>

              <RoomSelectionList
                plan={plan}
                level={level}
                selectedRoomId={selectedRoomId}
                onSelectRoom={selectRoom}
              />

              <div className="border border-midnight/15 bg-midnight p-6 text-ivory sm:p-7">
                <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-champagne">
                  Connected experience
                </p>
                <p className="mt-4 text-sm leading-7 text-ivory/60">
                  Open a plan from a property page to connect the listing, or
                  from Sky Gardens to connect a tower, floor and stable unit ID.
                </p>
                <div className="mt-6 space-y-3">
                  <Button asChild variant="outline" className="w-full">
                    <Link href="/properties">Browse properties</Link>
                  </Button>
                  <Button asChild variant="outline" className="w-full">
                    <Link href="/explore-3d?tower=A&floor=12&unit=A-12-03">
                      <Building2 aria-hidden="true" className="h-4 w-4" />
                      Sky Gardens explorer
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="w-full">
                    <Link
                      href={getVirtualTourLink({
                        unitId: unitId,
                        layoutId: layoutId,
                        roomId: selectedRoomId,
                        tower,
                        floor,
                      })}
                    >
                      <Play aria-hidden="true" className="h-4 w-4" />
                      Virtual interior tour
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {!hydrated ? (
            <p role="status" className="mt-5 text-xs text-charcoal/55">
              Restoring the layout, view, furnishing and selected room from the
              URL…
            </p>
          ) : null}
        </Container>
      </section>
    </main>
  );
}

export default FloorPlanExplorer;