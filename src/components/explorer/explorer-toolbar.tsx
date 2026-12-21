"use client";

import { useEffect, useRef, useState } from "react";
import {
  Aperture,
  Building2,
  Eye,
  Maximize,
  Minimize,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  CAMERA_VIEWS,
  CAMERA_VIEW_LABELS,
  type CameraView,
} from "@/lib/explorer-selection";
import { cn } from "@/lib/utils";
import type { TowerCode } from "@/types";

export function ExplorerToolbar({
  tower,
  cameraView,
  night,
  autoRotate,
  isolatedFloor,
  fullscreenTargetRef,
  onTowerChange,
  onCameraViewChange,
  onNightChange,
  onAutoRotateChange,
  onResetCamera,
  onToggleIsolation,
}: {
  tower: TowerCode;
  cameraView: CameraView;
  night: boolean;
  autoRotate: boolean;
  isolatedFloor: number | null;
  fullscreenTargetRef: React.RefObject<HTMLElement | null>;
  onTowerChange: (tower: TowerCode) => void;
  onCameraViewChange: (view: CameraView) => void;
  onNightChange: (night: boolean) => void;
  onAutoRotateChange: (autoRotate: boolean) => void;
  onResetCamera: () => void;
  onToggleIsolation: () => void;
}) {
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenSupported, setFullscreenSupported] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const update = () => {
      setFullscreen(document.fullscreenElement === fullscreenTargetRef.current);
      setFullscreenSupported(Boolean(document.fullscreenEnabled));
    };
    update();
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, [fullscreenTargetRef]);

  const toggleFullscreen = async () => {
    const target = fullscreenTargetRef.current;
    if (!target) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await target.requestFullscreen();
      }
    } catch {
      // The control remains harmless when the browser blocks full-screen.
    }
  };

  return (
    <div className="border border-white/12 bg-white/[0.035] p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-2 font-sans text-[9px] font-semibold uppercase tracking-[0.24em] text-stone">
          Towers
        </span>
        {(["A", "B", "C"] as TowerCode[]).map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => onTowerChange(code)}
            aria-pressed={tower === code}
            className={cn(
              "h-10 min-w-12 border px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] transition-colors",
              tower === code
                ? "border-champagne bg-champagne text-midnight"
                : "border-white/20 text-ivory/70 hover:border-champagne hover:text-champagne",
            )}
          >
            Tower {code}
          </button>
        ))}

        <span className="mx-2 hidden h-6 w-px bg-white/15 sm:block" />

        <button
          type="button"
          onClick={onToggleIsolation}
          aria-pressed={isolatedFloor !== null}
          className={cn(
            "inline-flex h-10 items-center gap-2 border px-4 font-sans text-[9px] font-semibold uppercase tracking-[0.18em] transition-colors",
            isolatedFloor !== null
              ? "border-champagne bg-champagne/15 text-champagne"
              : "border-white/20 text-ivory/70 hover:border-champagne hover:text-champagne",
          )}
        >
          <Building2 aria-hidden="true" className="h-3.5 w-3.5" />
          {isolatedFloor !== null
            ? `Floor ${isolatedFloor} isolated`
            : "Isolate floor"}
        </button>

        <div className="ml-auto flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNightChange(!night)}
            aria-pressed={night}
            className="inline-flex h-10 items-center gap-2 border border-white/20 px-4 font-sans text-[9px] font-semibold uppercase tracking-[0.18em] text-ivory/70 transition-colors hover:border-champagne hover:text-champagne"
          >
            {night ? (
              <Sun aria-hidden="true" className="h-3.5 w-3.5" />
            ) : (
              <Moon aria-hidden="true" className="h-3.5 w-3.5" />
            )}
            {night ? "Day" : "Night"}
          </button>
          <button
            type="button"
            onClick={() => onAutoRotateChange(!autoRotate)}
            aria-pressed={autoRotate}
            className="inline-flex h-10 items-center gap-2 border border-white/20 px-4 font-sans text-[9px] font-semibold uppercase tracking-[0.18em] text-ivory/70 transition-colors hover:border-champagne hover:text-champagne"
          >
            {autoRotate ? (
              <Pause aria-hidden="true" className="h-3.5 w-3.5" />
            ) : (
              <Play aria-hidden="true" className="h-3.5 w-3.5" />
            )}
            {autoRotate ? "Pause rotation" : "Auto rotate"}
          </button>
          {fullscreenSupported ? (
            <button
              ref={buttonRef}
              type="button"
              onClick={toggleFullscreen}
              aria-pressed={fullscreen}
              className="inline-flex h-10 items-center gap-2 border border-white/20 px-4 font-sans text-[9px] font-semibold uppercase tracking-[0.18em] text-ivory/70 transition-colors hover:border-champagne hover:text-champagne"
            >
              {fullscreen ? (
                <Minimize aria-hidden="true" className="h-3.5 w-3.5" />
              ) : (
                <Maximize aria-hidden="true" className="h-3.5 w-3.5" />
              )}
              {fullscreen ? "Exit full screen" : "Full screen"}
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
        <span className="mr-2 font-sans text-[9px] font-semibold uppercase tracking-[0.24em] text-stone">
          Camera
        </span>
        {CAMERA_VIEWS.map((view) => (
          <button
            key={view}
            type="button"
            onClick={() => onCameraViewChange(view)}
            aria-pressed={cameraView === view}
            className={cn(
              "h-9 border px-3 font-sans text-[9px] font-semibold uppercase tracking-[0.16em] transition-colors",
              cameraView === view
                ? "border-champagne bg-champagne text-midnight"
                : "border-white/15 text-ivory/60 hover:border-champagne hover:text-champagne",
            )}
          >
            {CAMERA_VIEW_LABELS[view]}
          </button>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onResetCamera}
          className="ml-auto"
        >
          <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
          Reset camera
        </Button>
        <span className="hidden items-center gap-2 font-sans text-[9px] uppercase tracking-[0.18em] text-ivory/40 lg:inline-flex">
          <Aperture aria-hidden="true" className="h-3.5 w-3.5" />
          Drag to orbit · Right-drag to pan · Scroll to zoom
        </span>
        <Eye aria-hidden="true" className="hidden h-4 w-4 text-stone lg:block" />
      </div>
    </div>
  );
}

export default ExplorerToolbar;