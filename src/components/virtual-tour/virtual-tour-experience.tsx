"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { TourMiniMap } from "@/components/virtual-tour/tour-mini-map";
import { TourCustomizer } from "@/components/virtual-tour/tour-customizer";
import { Button } from "@/components/ui/button";
import { useOptionalAuth } from "@/components/auth/auth-provider";
import { getAccountGateway } from "@/services/account";
import { detectWebGL } from "@/components/3d/webgl";
import { demoFloorPlanLayouts, getFloorPlanOrDefault } from "@/data/floor-plans";
import { useMounted } from "@/hooks/use-reduced-motion";
import { useTourUrlSync } from "@/lib/virtual-tour-links";
import {
  getAdjacentTourRooms,
  getCustomizationEstimate,
  getTourRoomInfo,
  getTourRoomLabel,
  getTourRooms,
} from "@/lib/virtual-tour-rooms";
import { getListingById } from "@/data/demo-data";
import {
  createDefaultPreferences,
  useVirtualTourStore,
} from "@/store/use-virtual-tour-store";
import {
  getRoomAreaSqft,
  type FloorPlanLayoutId,
} from "@/types/floor-plan";
import type { VirtualTourPreferences } from "@/types/virtual-tour";
import type { FloorPlanContext } from "@/lib/floor-plan-context";
import { formatAreaSqft } from "@/lib/utils";

const VirtualTourCanvas = dynamic(
  () => import("@/components/3d/virtual-tour-canvas"),
  { ssr: false },
);

export function VirtualTourExperience({
  initialContext,
  initialRoomId,
}: {
  initialContext: FloorPlanContext;
  initialRoomId?: string | null;
}) {
  const propertyKey = initialContext.unitId ?? "standalone";
  const [layoutId, setLayoutId] = useState<FloorPlanLayoutId>(
    initialContext.layoutId,
  );
  const plan = useMemo(() => getFloorPlanOrDefault(layoutId), [layoutId]);
  const tourRooms = useMemo(() => getTourRooms(plan), [plan]);

  const [roomId, setRoomId] = useState(() => {
    if (initialRoomId && plan.rooms.some((room) => room.id === initialRoomId)) {
      return initialRoomId;
    }
    return (
      tourRooms.find((room) => room.id === "living")?.id ??
      tourRooms[0]?.id ??
      "living"
    );
  });
  const [transitionKey, setTransitionKey] = useState(0);
  const [transitioning, setTransitioning] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [saveNotice, setSaveNotice] = useState("");
  const auth = useOptionalAuth();
  const viewportRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const record = useVirtualTourStore(
    (state) => state.records[`${propertyKey}::${layoutId}`],
  );
  const initialize = useVirtualTourStore((state) => state.initialize);
  const updatePreference = useVirtualTourStore(
    (state) => state.updatePreference,
  );
  const savePreferences = useVirtualTourStore(
    (state) => state.savePreferences,
  );
  const resetPreferences = useVirtualTourStore(
    (state) => state.resetPreferences,
  );
  const comparisonMode = useVirtualTourStore(
    (state) => state.comparisonMode,
  );
  const setComparisonMode = useVirtualTourStore(
    (state) => state.setComparisonMode,
  );

  const fallback = useMemo(
    () => createDefaultPreferences(propertyKey, layoutId),
    [layoutId, propertyKey],
  );
  const preferences = record ?? fallback;
  const currentRoom = plan.rooms.find((room) => room.id === roomId) ?? plan.rooms[0];
  const roomInfo = getTourRoomInfo(plan, currentRoom.id);
  const { previous, next } = getAdjacentTourRooms(plan, currentRoom.id);
  const estimate = getCustomizationEstimate(plan, preferences);
  const mounted = useMounted();
  const webgl = useMemo(
    () => (mounted ? detectWebGL() : null),
    [mounted],
  );

  useTourUrlSync({ propertyKey, layoutId, roomId });

  useEffect(() => {
    initialize(propertyKey, layoutId);
  }, [initialize, layoutId, propertyKey]);

  useEffect(() => {
    const handleFullscreen = () => {
      setFullscreen(document.fullscreenElement === viewportRef.current);
    };
    document.addEventListener("fullscreenchange", handleFullscreen);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreen);
  }, []);

  const goToRoom = (nextRoomId: string) => {
    const target = plan.rooms.find((room) => room.id === nextRoomId);
    if (!target) return;
    setRoomId(nextRoomId);
    setTransitionKey((value) => value + 1);
    setTransitioning(true);
    window.setTimeout(() => setTransitioning(false), 900);
  };

  const goToPrevious = () => goToRoom(previous.id);
  const goToNext = () => goToRoom(next.id);

  const changeLayout = (nextLayout: FloorPlanLayoutId) => {
    const nextPlan = getFloorPlanOrDefault(nextLayout);
    const nextRooms = getTourRooms(nextPlan);
    setLayoutId(nextLayout);
    setRoomId(
      nextRooms.find((room) => room.id === "living")?.id ??
        nextRooms[0]?.id ??
        "living",
    );
    setTransitionKey((value) => value + 1);
  };

  const toggleFullscreen = async () => {
    const target = viewportRef.current;
    if (!target) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await target.requestFullscreen();
      }
    } catch {
      // Fullscreen is optional; the tour remains usable without it.
    }
  };

  const save = () => {
    const saved = savePreferences(propertyKey, layoutId);
    setSaveNotice(
      `Saved locally at ${new Date(saved.savedAt!).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      })}`,
    );
  };

  const reset = () => {
    resetPreferences(propertyKey, layoutId);
    setComparisonMode("single");
    setSaveNotice("Customization reset to the original finishes.");
  };

  const saveToAccount = async () => {
    if (!auth?.session) return;
    try {
      await getAccountGateway().saveInteriorConfiguration(auth.session.user.id, {
        propertyKey,
        layoutId,
        wallColor: preferences.wallColor,
        flooring: preferences.flooring,
        furnitureStyle: preferences.furnitureStyle,
        lighting: preferences.lighting,
      });
      setSaveNotice("Configuration saved to your account.");
    } catch {
      setSaveNotice("Unable to save the configuration. Please try again.");
    }
  };

  // "Before" always represents the original demonstration finishes; "after"
  // reflects the current customised state.
  const beforePreferences = fallback;
  const showCompare =
    comparisonMode === "compare" && webgl === true && mounted;

  const sceneProps = {
    plan,
    room: currentRoom,
    preferences,
    transitionKey,
    interactive: true,
    autoRotate,
    onHotspotSelect: goToRoom,
  } as const;

  const levelLabel = `Level ${currentRoom.level + 1}`;

  return (
    <main id="main-content" className="bg-midnight text-ivory">
      <section className="border-b border-white/10 pb-12 pt-36 sm:pt-44">
        <div className="mx-auto w-full max-w-[1560px] px-6 sm:px-10 lg:px-16">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.34em] text-champagne">
                Elevora · Virtual interior tour
              </p>
              <h1 className="mt-7 font-display text-[clamp(3.2rem,7vw,6.5rem)] leading-[0.96] [text-wrap:balance]">
                Step inside your future home.
              </h1>
              <p className="mt-7 max-w-2xl text-base leading-8 text-ivory/65 sm:text-lg">
                A procedural 360° walkthrough built from the Phase 05 floor
                geometry. Move room to room, customise finishes and lighting,
                compare before and after, and save your preferences locally.
              </p>
            </div>
            <div className="lg:col-span-4">
              <div className="border border-white/12 bg-white/[0.035] p-6">
                <p className="font-sans text-[9px] font-semibold uppercase tracking-[0.26em] text-stone">
                  Connected residence
                </p>
                <p className="mt-3 font-display text-2xl text-ivory">
                  {initialContext.unitLabel}
                </p>
                <p className="mt-2 text-xs leading-6 text-ivory/55">
                  {initialContext.source === "inventory"
                    ? `Tower ${initialContext.tower} · Floor ${initialContext.floor} · Unit ${initialContext.unitId}`
                    : initialContext.source === "listing"
                      ? `Property ${initialContext.unitId}`
                      : "Standalone demonstration layout"}
                </p>
                <p className="mt-4 flex items-start gap-2 text-[10px] leading-5 text-ivory/45">
                  <Sparkles
                    aria-hidden="true"
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne"
                  />
                  Preferences are isolated per property and layout. Another
                  property keeps its own finishes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1560px] px-6 py-8 sm:px-10 sm:py-10 lg:px-16">
        <div className="flex flex-col gap-4 border border-white/12 bg-white/[0.035] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor="tour-layout"
              className="font-sans text-[9px] font-semibold uppercase tracking-[0.22em] text-stone"
            >
              Layout
            </label>
            <select
              id="tour-layout"
              value={layoutId}
              onChange={(event) =>
                changeLayout(event.target.value as FloorPlanLayoutId)
              }
              className="h-11 border border-white/20 bg-midnight px-4 font-sans text-sm text-ivory focus-visible:border-champagne focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne/40"
            >
              {demoFloorPlanLayouts.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.configuration} · {item.name}
                </option>
              ))}
            </select>
            <span className="hidden h-6 w-px bg-white/15 sm:block" />
            <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-ivory/55">
              {plan.configuration} · {formatAreaSqft(plan.carpetAreaSqft)} carpet
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={goToPrevious}
              className="inline-flex h-11 items-center gap-2 border border-white/20 px-4 font-sans text-[9px] font-semibold uppercase tracking-[0.18em] text-ivory/75 transition-colors hover:border-champagne hover:text-champagne"
              aria-label={`Previous room: ${previous.name}`}
            >
              <ChevronLeft aria-hidden="true" className="h-4 w-4" />
              Previous
            </button>
            <button
              type="button"
              onClick={goToNext}
              className="inline-flex h-11 items-center gap-2 border border-white/20 px-4 font-sans text-[9px] font-semibold uppercase tracking-[0.18em] text-ivory/75 transition-colors hover:border-champagne hover:text-champagne"
              aria-label={`Next room: ${next.name}`}
            >
              Next
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            </button>
            <span className="hidden h-6 w-px bg-white/15 sm:block" />
            <button
              type="button"
              onClick={() => setAutoRotate((value) => !value)}
              aria-pressed={autoRotate}
              className="inline-flex h-11 items-center gap-2 border border-white/20 px-4 font-sans text-[9px] font-semibold uppercase tracking-[0.18em] text-ivory/75 transition-colors hover:border-champagne hover:text-champagne"
            >
              {autoRotate ? (
                <Pause aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Play aria-hidden="true" className="h-4 w-4" />
              )}
              {autoRotate ? "Pause rotate" : "Auto rotate"}
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex h-11 items-center gap-2 border border-white/20 px-4 font-sans text-[9px] font-semibold uppercase tracking-[0.18em] text-ivory/75 transition-colors hover:border-champagne hover:text-champagne"
            >
              {fullscreen ? (
                <Minimize aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Maximize aria-hidden="true" className="h-4 w-4" />
              )}
              {fullscreen ? "Exit full screen" : "Full screen"}
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-12">
          <div className="xl:col-span-8">
            <div
              ref={viewportRef}
              className="relative overflow-hidden border border-white/12 bg-[#0e0e0e] fullscreen:h-screen fullscreen:w-screen"
              onTouchStartCapture={(event) => {
                const touch = event.touches[0];
                touchStartRef.current = { x: touch.clientX, y: touch.clientY };
              }}
              onTouchEndCapture={(event) => {
                const start = touchStartRef.current;
                const touch = event.changedTouches[0];
                if (!start || !touch) return;
                const deltaX = touch.clientX - start.x;
                const deltaY = touch.clientY - start.y;
                if (Math.abs(deltaX) > 70 && Math.abs(deltaX) > Math.abs(deltaY)) {
                  if (deltaX < 0) goToNext();
                  else goToPrevious();
                }
                touchStartRef.current = null;
              }}
            >
              {webgl === false ? (
                <div className="flex min-h-[560px] items-center justify-center p-8">
                  <div className="max-w-lg text-center">
                    <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-champagne">
                      Static tour fallback
                    </p>
                    <h2 className="mt-4 font-display text-4xl">
                      WebGL is unavailable.
                    </h2>
                    <p className="mt-4 text-sm leading-7 text-ivory/60">
                      The procedural 3D tour cannot run on this device. You can
                      still use the room menu and mini floor plan to navigate
                      every room and review dimensions. No external panorama is
                      substituted.
                    </p>
                    <div className="mx-auto mt-7 max-w-sm">
                      <TourMiniMap
                        plan={plan}
                        level={currentRoom.level}
                        currentRoomId={currentRoom.id}
                        onSelectRoom={goToRoom}
                        onLevelChange={(level) => {
                          const first = tourRooms.find(
                            (room) => room.level === level,
                          );
                          if (first) goToRoom(first.id);
                        }}
                      />
                    </div>
                  </div>
                </div>
              ) : webgl === null ? (
                <div className="flex min-h-[560px] items-center justify-center">
                  <p className="font-sans text-[10px] uppercase tracking-[0.3em] text-champagne">
                    Preparing the procedural interior
                  </p>
                </div>
              ) : showCompare ? (
                <div className="grid min-h-[560px] lg:grid-cols-2">
                  <div className="relative border-b border-white/12 lg:border-b-0 lg:border-r">
                    <span className="absolute left-4 top-4 z-10 bg-midnight/85 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.22em] text-ivory/70">
                      Before
                    </span>
                    <div className="h-[560px]">
                      <VirtualTourCanvas
                        key={`before-${layoutId}`}
                        plan={plan}
                        room={currentRoom}
                        preferences={beforePreferences}
                        transitionKey={transitionKey}
                        interactive={false}
                        autoRotate={false}
                      />
                    </div>
                  </div>
                  <div className="relative">
                    <span className="absolute left-4 top-4 z-10 bg-champagne px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.22em] text-midnight">
                      After
                    </span>
                    <div className="h-[560px]">
                      <VirtualTourCanvas
                        key={`after-${layoutId}`}
                        plan={plan}
                        room={currentRoom}
                        preferences={preferences}
                        transitionKey={transitionKey}
                        interactive
                        autoRotate={autoRotate}
                        onHotspotSelect={goToRoom}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="relative h-[560px] sm:h-[640px]">
                  <VirtualTourCanvas
                    key={layoutId}
                    {...sceneProps}
                  />
                </div>
              )}

              {transitioning ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-midnight/80 transition-opacity duration-300"
                >
                  <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.32em] text-champagne">
                    Moving to {roomInfo?.tourLabel ?? "room"}
                  </p>
                </div>
              ) : null}

              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-3 bg-gradient-to-t from-midnight/95 via-midnight/50 to-transparent p-5 pt-14 sm:flex-row sm:items-end sm:justify-between sm:p-6">
                <div>
                  <p className="font-sans text-[9px] font-semibold uppercase tracking-[0.26em] text-champagne">
                    {levelLabel} · Room {tourRooms.findIndex((room) => room.id === currentRoom.id) + 1} of {tourRooms.length}
                  </p>
                  <h2 className="mt-2 font-display text-3xl text-ivory sm:text-4xl">
                    {roomInfo?.tourLabel ?? currentRoom.name}
                  </h2>
                  <p className="mt-2 text-xs text-ivory/60">
                    {roomInfo?.dimensions} · {formatAreaSqft(roomInfo?.areaSqft ?? 0)}
                  </p>
                </div>
                <p className="max-w-xs text-[10px] leading-5 text-ivory/50">
                  Drag or swipe to look 360° · Scroll/pinch to zoom · Swipe
                  left/right for previous/next room
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              <TourMiniMap
                plan={plan}
                level={currentRoom.level}
                currentRoomId={currentRoom.id}
                onSelectRoom={goToRoom}
                onLevelChange={(level) => {
                  const first = tourRooms.find((room) => room.level === level);
                  if (first) goToRoom(first.id);
                }}
              />
              <div className="border border-white/12 bg-white/[0.035] p-5">
                <p className="font-sans text-[9px] font-semibold uppercase tracking-[0.24em] text-champagne">
                  Room information
                </p>
                <h3 className="mt-3 font-display text-2xl text-ivory">
                  {roomInfo?.tourLabel}
                </h3>
                <p className="mt-2 text-xs text-ivory/55">
                  {roomInfo?.name} · {roomInfo?.type}
                </p>
                <ul className="mt-4 space-y-2">
                  {roomInfo?.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-center gap-2 text-xs text-ivory/70"
                    >
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-champagne"
                      />
                      {feature}
                    </li>
                  ))}
                </ul>
                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-xs">
                  <div>
                    <p className="text-stone">Dimensions</p>
                    <p className="mt-1 text-ivory">{roomInfo?.dimensions}</p>
                  </div>
                  <div>
                    <p className="text-stone">Area</p>
                    <p className="mt-1 text-ivory">
                      {formatAreaSqft(roomInfo?.areaSqft ?? 0)}
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-[10px] leading-5 text-ivory/40">
                  Dimensions and area come directly from the Phase 05 floor
                  model. This is a procedural tour, not a photographic panorama.
                </p>
              </div>
            </div>

            <div data-testid="room-selection-menu" className="mt-5 border border-white/12 bg-white/[0.035] p-5">
              <div className="flex items-center justify-between gap-4">
                <p className="font-sans text-[9px] font-semibold uppercase tracking-[0.24em] text-champagne">
                  Room selection menu
                </p>
                <Compass aria-hidden="true" className="h-4 w-4 text-stone" />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {tourRooms.map((room) => {
                  const active = room.id === currentRoom.id;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => goToRoom(room.id)}
                      aria-pressed={active}
                      className={`border px-3 py-3 text-left transition-colors ${
                        active
                          ? "border-champagne bg-champagne/15"
                          : "border-white/12 hover:border-champagne/55"
                      }`}
                    >
                      <span className="block font-display text-lg leading-tight text-ivory">
                        {getTourRoomLabel(room)}
                      </span>
                      <span className="mt-1 block text-[9px] uppercase tracking-[0.16em] text-stone">
                        Level {room.level + 1} · {formatAreaSqft(getRoomAreaSqft(room))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="xl:col-span-4">
            <TourCustomizer
              wallColor={preferences.wallColor}
              flooring={preferences.flooring}
              furnitureStyle={preferences.furnitureStyle}
              lighting={preferences.lighting}
              estimate={estimate}
              savedAt={preferences.savedAt}
              comparisonMode={comparisonMode}
              onChangeWall={(value) =>
                updatePreference(propertyKey, layoutId, { wallColor: value })
              }
              onChangeFlooring={(value) =>
                updatePreference(propertyKey, layoutId, { flooring: value })
              }
              onChangeFurniture={(value) =>
                updatePreference(propertyKey, layoutId, {
                  furnitureStyle: value,
                })
              }
              onChangeLighting={(value) =>
                updatePreference(propertyKey, layoutId, { lighting: value })
              }
              onSave={save}
              onReset={reset}
              onToggleCompare={() =>
                setComparisonMode(
                  comparisonMode === "compare" ? "single" : "compare",
                )
              }
            />
            {auth?.session ? (
              <Button
                type="button"
                className="mt-4 w-full"
                onClick={() => void saveToAccount()}
              >
                Save configuration to account
              </Button>
            ) : (
              <Button asChild variant="outline" className="mt-4 w-full">
                <Link href="/login">Sign in to save to account</Link>
              </Button>
            )}
            {saveNotice ? (
              <p
                role="status"
                className="mt-4 border border-champagne/40 bg-champagne/10 px-5 py-4 text-xs leading-6 text-champagne"
              >
                {saveNotice}
              </p>
            ) : null}
            <div className="mt-5 border border-white/12 bg-white/[0.035] p-6">
              <p className="font-sans text-[9px] font-semibold uppercase tracking-[0.24em] text-champagne">
                Continue exploring
              </p>
              <div className="mt-5 space-y-3">
                <Button asChild variant="outline" className="w-full">
                  <Link href={`/floor-plans?unit=${encodeURIComponent(propertyKey)}&layout=${layoutId}`}>
                    <Box aria-hidden="true" className="h-4 w-4" />
                    Open floor-plan studio
                  </Link>
                </Button>
                {initialContext.source === "listing" ? (
                  <Button asChild variant="outline" className="w-full">
                    <Link href={`/properties/${getListingSlug(initialContext.unitId)}`}>
                      <Eye aria-hidden="true" className="h-4 w-4" />
                      Back to property
                    </Link>
                  </Button>
                ) : null}
                {initialContext.source === "inventory" ? (
                  <Button asChild variant="outline" className="w-full">
                    <Link
                      href={`/explore-3d?tower=${initialContext.tower}&floor=${initialContext.floor}&unit=${initialContext.unitId}`}
                    >
                      <RotateCcw aria-hidden="true" className="h-4 w-4" />
                      Back to Sky Gardens
                    </Link>
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function getListingSlug(unitId: string | null): string {
  if (!unitId) return "";
  return getListingById(unitId)?.slug ?? "";
}

export default VirtualTourExperience;
