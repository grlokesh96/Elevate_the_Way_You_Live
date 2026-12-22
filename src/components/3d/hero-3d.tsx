"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { Moon, Pause, Play, RotateCcw, Sun } from "lucide-react";
import { useState } from "react";

import { useVisibleWebGL } from "@/hooks/use-visible-webgl";
import { usePrefersReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";

const HeroScene = dynamic(
  () => import("@/components/3d/hero-scene").then((module) => module.HeroScene),
  { ssr: false },
);

export function Hero3D() {
  const reducedMotion = usePrefersReducedMotion();
  const { ref, active, webgl } = useVisibleWebGL();
  const [ready, setReady] = useState(false);
  const [night, setNight] = useState(false);
  const [userPaused, setUserPaused] = useState<boolean | null>(null);
  const paused = userPaused ?? reducedMotion;
  const [resetSignal, setResetSignal] = useState(0);

  const showScene = webgl === true;

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden bg-midnight">
      <Image
        src="/images/hero-elevora.jpg"
        alt="Cinematic fictional luxury residential tower in Hyderabad at blue hour"
        fill
        priority
        sizes="100vw"
        className={cn(
          "object-cover object-center transition-opacity duration-1000",
          showScene && ready ? "opacity-0" : "opacity-100",
        )}
      />
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 transition-colors duration-700",
          night ? "bg-midnight/55" : "bg-midnight/15",
        )}
      />

      {showScene ? (
        <div
          className={cn(
            "absolute inset-0 transition-opacity duration-1000",
            ready ? "opacity-100" : "opacity-0",
          )}
        >
          <HeroScene
            active={active}
            night={night}
            paused={paused}
            resetSignal={resetSignal}
            onReady={() => setReady(true)}
          />
        </div>
      ) : null}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-midnight via-midnight/40 to-midnight/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-midnight/65 via-transparent to-transparent"
      />

      {webgl === null || (showScene && !ready) ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-24 z-10 flex flex-col items-center gap-4 sm:bottom-28">
          <p className="font-sans text-[10px] uppercase tracking-[0.34em] text-champagne">
            Preparing the architectural scene
          </p>
          <div className="h-px w-40 overflow-hidden bg-white/20">
            <div className="elevora-loading-line h-full w-full bg-champagne" />
          </div>
        </div>
      ) : null}

      {webgl === false ? (
        <div
          role="status"
          className="absolute left-6 top-28 z-20 max-w-sm border border-white/15 bg-midnight/75 px-5 py-4 backdrop-blur-md sm:left-10 lg:left-16"
        >
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-champagne">
            Static architectural preview
          </p>
          <p className="mt-2 text-xs leading-6 text-ivory/70">
            WebGL is unavailable on this device, so the interactive scene has
            been replaced with a lightweight poster. All property search and
            enquiry features remain available.
          </p>
        </div>
      ) : null}

      <div className="absolute bottom-6 right-6 z-20 flex flex-wrap items-center justify-end gap-2 sm:bottom-8 sm:right-10 lg:right-16">
        <button
          type="button"
          onClick={() => setNight((value) => !value)}
          aria-pressed={night}
          className="inline-flex h-11 w-11 items-center justify-center sm:w-auto sm:gap-2 border border-white/20 bg-midnight/65 sm:px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory backdrop-blur-md transition-colors hover:border-champagne hover:text-champagne focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne"
        >
          {night ? (
            <Sun aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
          ) : (
            <Moon aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
          )}
          <span className="sr-only sm:not-sr-only">
            {night ? "Day mode" : "Night mode"}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setUserPaused(!paused)}
          aria-pressed={paused}
          className="inline-flex h-11 w-11 items-center justify-center sm:w-auto sm:gap-2 border border-white/20 bg-midnight/65 sm:px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory backdrop-blur-md transition-colors hover:border-champagne hover:text-champagne focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne"
        >
          {paused ? (
            <Play aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
          ) : (
            <Pause aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
          )}
          <span className="sr-only sm:not-sr-only">
            {paused ? "Play animations" : "Pause animations"}
          </span>
        </button>
        {showScene ? (
          <button
            type="button"
            onClick={() => setResetSignal((value) => value + 1)}
            className="inline-flex h-11 w-11 items-center justify-center border border-white/20 bg-midnight/65 text-ivory backdrop-blur-md transition-colors hover:border-champagne hover:text-champagne focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne"
            aria-label="Reset 3D camera"
          >
            <RotateCcw
              aria-hidden="true"
              className="h-4 w-4"
              strokeWidth={1.5}
            />
          </button>
        ) : null}
      </div>
    </div>
  );
}

export default Hero3D;
