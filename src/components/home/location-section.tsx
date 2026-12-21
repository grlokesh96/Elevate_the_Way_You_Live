"use client";

import dynamic from "next/dynamic";
import { Map, MapPin, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";

import { Reveal } from "@/components/animations/reveal";
import { Container, SectionHeading } from "@/components/layout/container";
import { detectWebGL } from "@/components/3d/webgl";
import {
  LOCATION_ADVANTAGES,
  LOCATION_CATEGORY_LABELS,
  type LocationAdvantage,
} from "@/data/home-content";
import { CATEGORY_COLORS } from "@/components/home/location-map";
import { useMounted, usePrefersReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";

const LocationMap = dynamic(() => import("@/components/home/location-map"), {
  ssr: false,
});

type CategoryFilter = "all" | LocationAdvantage["category"];

function SchematicMap({
  places,
  selectedPlace,
  onSelectPlace,
}: {
  places: LocationAdvantage[];
  selectedPlace: LocationAdvantage | null;
  onSelectPlace: (place: LocationAdvantage) => void;
}) {
  const project = (lat: number, lng: number) => ({
    left: `${((lng - 78.2) / 0.42) * 100}%`,
    top: `${((17.6 - lat) / 0.42) * 100}%`,
  });

  return (
    <div
      className="relative h-full min-h-[480px] overflow-hidden bg-[#171b1c]"
      role="region"
      aria-label="Schematic fallback map of sample nearby places"
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 800 600"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern id="map-grid" width="80" height="80" patternUnits="userSpaceOnUse">
            <path
              d="M 80 0 L 0 0 0 80"
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.045"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="800" height="600" fill="url(#map-grid)" />
        <path
          d="M-20 475 C 160 395, 236 447, 390 342 S 650 196, 830 218"
          fill="none"
          stroke="#c8a96b"
          strokeOpacity="0.42"
          strokeWidth="8"
        />
        <path
          d="M90 -20 C 160 130, 110 260, 205 620"
          fill="none"
          stroke="#f8f5ef"
          strokeOpacity="0.11"
          strokeWidth="3"
        />
        <path
          d="M590 -20 C 510 160, 620 330, 560 620"
          fill="none"
          stroke="#f8f5ef"
          strokeOpacity="0.11"
          strokeWidth="3"
        />
        <path
          d="M-20 210 C 230 250, 460 180, 830 350"
          fill="none"
          stroke="#f8f5ef"
          strokeOpacity="0.09"
          strokeWidth="3"
        />
        <text x="620" y="190" fill="#c8a96b" fillOpacity="0.8" fontSize="12" letterSpacing="2">
          OUTER RING ROAD
        </text>
        <text x="70" y="540" fill="#a6a29b" fontSize="11" letterSpacing="2">
          SCHEMATIC · NOT TO SCALE
        </text>
      </svg>

      <div className="absolute left-[52%] top-[48%] -translate-x-1/2 -translate-y-1/2">
        <span className="relative flex h-5 w-5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-champagne opacity-40" />
          <span className="relative inline-flex h-5 w-5 rounded-full border-2 border-midnight bg-champagne" />
        </span>
        <span className="absolute left-7 top-1/2 w-max -translate-y-1/2 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-champagne">
          Elevora sample address
        </span>
      </div>

      {places.map((place) => {
        const position = project(place.coordinates.lat, place.coordinates.lng);
        const selected = selectedPlace?.id === place.id;
        return (
          <button
            key={place.id}
            type="button"
            onClick={() => onSelectPlace(place)}
            aria-label={`${place.name}, ${place.travelTime}`}
            className="group absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: position.left, top: position.top }}
          >
            <span
              className={cn(
                "block rounded-full border-2 border-midnight transition-transform group-hover:scale-125",
                selected ? "h-5 w-5" : "h-3.5 w-3.5",
              )}
              style={{ backgroundColor: CATEGORY_COLORS[place.category] }}
            />
            {selected ? (
              <span className="absolute left-6 top-1/2 w-max max-w-48 -translate-y-1/2 bg-midnight/90 px-3 py-2 text-left text-[10px] leading-5 text-ivory shadow-lg">
                {place.name}
                <span className="block text-champagne">
                  {place.travelTime} · sample
                </span>
              </span>
            ) : null}
          </button>
        );
      })}

      <div className="absolute bottom-5 left-5 border border-white/10 bg-midnight/80 px-4 py-3 backdrop-blur-sm">
        <p className="font-sans text-[9px] uppercase tracking-[0.24em] text-champagne">
          Free-compatible fallback
        </p>
        <p className="mt-1 text-[10px] text-ivory/55">
          Sample positions · Not geographically exact
        </p>
      </div>
    </div>
  );
}

export function LocationSection() {
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [selectedPlace, setSelectedPlace] = useState<LocationAdvantage | null>(
    LOCATION_ADVANTAGES[0],
  );
  const [mapFailed, setMapFailed] = useState(false);
  const [mapAttempt, setMapAttempt] = useState(0);
  const [forceSchematic, setForceSchematic] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  const places = useMemo(
    () =>
      category === "all"
        ? LOCATION_ADVANTAGES
        : LOCATION_ADVANTAGES.filter((place) => place.category === category),
    [category],
  );

  const mounted = useMounted();
  const webglAvailable = useMemo(
    () => (mounted ? detectWebGL() : false),
    [mounted],
  );
  const useLiveMap =
    webglAvailable && !mapFailed && !forceSchematic && !reducedMotion;

  const showSchematic = !useLiveMap;

  return (
    <section id="location" className="scroll-mt-20 bg-midnight py-24 text-ivory sm:py-32">
      <Container>
        <Reveal>
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              tone="light"
              eyebrow="Location advantages"
              title="Connected to the city that matters."
              description="Explore sample schools, healthcare, metro links, workplaces, dining and the airport around a fictional central Hyderabad address."
            />
            <p className="max-w-xs border-l-2 border-champagne pl-5 text-xs leading-6 text-ivory/55">
              Places and travel times are illustrative sample data. No live
              traffic, routing or distance service is used.
            </p>
          </div>
        </Reveal>

        <Reveal className="mt-12" delay={0.08}>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter nearby places">
            <button
              type="button"
              onClick={() => setCategory("all")}
              aria-pressed={category === "all"}
              className={cn(
                "h-10 border px-4 font-sans text-[9px] font-semibold uppercase tracking-[0.18em] transition-colors",
                category === "all"
                  ? "border-champagne bg-champagne text-midnight"
                  : "border-white/20 text-ivory/65 hover:border-champagne hover:text-champagne",
              )}
            >
              All places
            </button>
            {(Object.keys(LOCATION_CATEGORY_LABELS) as LocationAdvantage["category"][]).map(
              (item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  aria-pressed={category === item}
                  className={cn(
                    "h-10 border px-4 font-sans text-[9px] font-semibold uppercase tracking-[0.18em] transition-colors",
                    category === item
                      ? "border-champagne bg-champagne text-midnight"
                      : "border-white/20 text-ivory/65 hover:border-champagne hover:text-champagne",
                  )}
                >
                  {LOCATION_CATEGORY_LABELS[item]}
                </button>
              ),
            )}
          </div>
        </Reveal>

        <Reveal className="mt-6" delay={0.12}>
          <div className="grid border border-white/12 lg:grid-cols-12">
            <div className="relative min-h-[480px] lg:col-span-8">
              {showSchematic ? (
                <SchematicMap
                  places={places}
                  selectedPlace={selectedPlace}
                  onSelectPlace={setSelectedPlace}
                />
              ) : (
                <LocationMap
                  key={mapAttempt}
                  places={places}
                  selectedPlace={selectedPlace}
                  onSelectPlace={setSelectedPlace}
                  onUnavailable={() => setMapFailed(true)}
                />
              )}
              <div className="absolute bottom-5 right-5 flex flex-col gap-2">
                {webglAvailable ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (showSchematic) {
                        setForceSchematic(false);
                        setMapFailed(false);
                        setMapAttempt((value) => value + 1);
                      } else {
                        setForceSchematic(true);
                      }
                    }}
                    className="inline-flex h-10 items-center gap-2 border border-white/20 bg-midnight/85 px-4 font-sans text-[9px] font-semibold uppercase tracking-[0.18em] text-ivory backdrop-blur-md transition-colors hover:border-champagne hover:text-champagne"
                  >
                    {showSchematic ? (
                      <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                    ) : (
                      <Map aria-hidden="true" className="h-3.5 w-3.5" />
                    )}
                    {showSchematic ? "Try live map" : "Schematic map"}
                  </button>
                ) : null}
              </div>
            </div>

            <div className="border-t border-white/12 lg:col-span-4 lg:border-l lg:border-t-0">
              <div className="flex items-center justify-between border-b border-white/12 px-6 py-5">
                <p className="font-sans text-[10px] uppercase tracking-[0.24em] text-champagne">
                  {places.length} sample places
                </p>
                <MapPin aria-hidden="true" className="h-4 w-4 text-stone" />
              </div>
              <ul className="max-h-[420px] overflow-y-auto">
                {places.map((place) => (
                  <li key={place.id} className="border-b border-white/10">
                    <button
                      type="button"
                      onClick={() => setSelectedPlace(place)}
                      className={cn(
                        "flex w-full items-start justify-between gap-4 px-6 py-5 text-left transition-colors",
                        selectedPlace?.id === place.id
                          ? "bg-champagne/10"
                          : "hover:bg-white/[0.035]",
                      )}
                    >
                      <span>
                        <span className="flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{
                              backgroundColor: CATEGORY_COLORS[place.category],
                            }}
                          />
                          <span className="font-display text-xl leading-tight text-ivory">
                            {place.name}
                          </span>
                        </span>
                        <span className="mt-2 block pl-4 text-[10px] uppercase tracking-[0.18em] text-stone">
                          {LOCATION_CATEGORY_LABELS[place.category]} · {place.locality}
                        </span>
                      </span>
                      <span className="shrink-0 font-sans text-xs text-champagne">
                        {place.travelTime}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="px-6 py-5 text-[10px] leading-5 text-ivory/45">
                Sample travel times from the fictional central address. Not
                directions or a commitment of accessibility.
              </p>
            </div>
          </div>
          <p className="mt-4 text-[10px] uppercase tracking-[0.2em] text-ivory/40">
            {showSchematic
              ? "Schematic map active · Free-compatible fallback"
              : "Live map uses OpenStreetMap tiles · © OpenStreetMap contributors"}
          </p>
        </Reveal>
      </Container>
    </section>
  );
}

export default LocationSection;