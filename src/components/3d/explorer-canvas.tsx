"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useMemo, useRef, useState } from "react";

import { detectWebGL } from "@/components/3d/webgl";
import { useMounted } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";
import type {
  CameraView,
  ExplorerSelection,
} from "@/lib/explorer-selection";

const ExplorerScene = dynamic(() => import("@/components/3d/explorer-scene"), {
  ssr: false,
});

export function ExplorerCanvas({
  selection,
  night,
  autoRotate,
  cameraView,
  cameraResetToken,
  onTowerSelect,
  onFloorSelect,
  onUnitSelect,
}: {
  selection: ExplorerSelection;
  night: boolean;
  autoRotate: boolean;
  cameraView: CameraView;
  cameraResetToken: number;
  onTowerSelect: (tower: "A" | "B" | "C") => void;
  onFloorSelect: (tower: "A" | "B" | "C", floor: number) => void;
  onUnitSelect: (unitId: string) => void;
}) {
  const mounted = useMounted();
  const webgl = useMemo(() => (mounted ? detectWebGL() : null), [mounted]);
  const [ready, setReady] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={containerRef}
      className="relative h-full min-h-[560px] w-full overflow-hidden bg-midnight"
      data-webgl-state={webgl === null ? "loading" : webgl ? "supported" : "unavailable"}
    >
      <Image
        src="/images/hero-elevora.jpg"
        alt="Fictional Elevora Sky Gardens masterplan at blue hour"
        fill
        priority
        sizes="100vw"
        className={cn(
          "object-cover transition-opacity duration-1000",
          webgl === true && ready ? "opacity-0" : "opacity-55",
        )}
      />

      {webgl === true ? (
        <div
          className={cn(
            "absolute inset-0 transition-opacity duration-700",
            ready ? "opacity-100" : "opacity-0",
          )}
        >
          <ExplorerScene
            selection={selection}
            night={night}
            autoRotate={autoRotate}
            cameraView={cameraView}
            cameraResetToken={cameraResetToken}
            onTowerSelect={onTowerSelect}
            onFloorSelect={onFloorSelect}
            onUnitSelect={onUnitSelect}
            onReady={() => setReady(true)}
          />
        </div>
      ) : null}

      {webgl === null || (webgl === true && !ready) ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-midnight/35">
          <div className="text-center">
            <p className="font-sans text-[10px] uppercase tracking-[0.3em] text-champagne">
              Loading the 240-home masterplan
            </p>
            <div className="mx-auto mt-4 h-px w-44 overflow-hidden bg-white/20">
              <div className="elevora-loading-line h-full w-full bg-champagne" />
            </div>
          </div>
        </div>
      ) : null}

      {webgl === false ? (
        <div
          role="status"
          className="absolute left-5 top-5 max-w-sm border border-white/15 bg-midnight/85 px-5 py-4 backdrop-blur-md"
        >
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-champagne">
            Static masterplan preview
          </p>
          <p className="mt-2 text-xs leading-6 text-ivory/65">
            WebGL is unavailable, so the interactive scene has been replaced
            with a lightweight poster. Tower, floor and apartment selection
            remains fully functional in the accessible list.
          </p>
        </div>
      ) : null}
    </div>
  );
}

export default ExplorerCanvas;