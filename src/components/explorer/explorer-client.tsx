"use client";

import { useRef, useState } from "react";
import { Building2, Layers3, Link2, MousePointer2 } from "lucide-react";

import { ExplorerCanvas } from "@/components/3d/explorer-canvas";
import { Reveal } from "@/components/animations/reveal";
import { ExplorerToolbar } from "@/components/explorer/explorer-toolbar";
import {
  AvailabilityLegend,
  ExplorerUnitList,
} from "@/components/explorer/explorer-unit-list";
import {
  ExplorerUnitPanel,
  ScheduleVisitDialog,
} from "@/components/explorer/explorer-unit-panel";
import { Container, SectionHeading } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import {
  getInventoryAvailabilityCounts,
  getTowerByCode,
} from "@/data/inventory";
import { useAdminDataStore } from "@/store/use-admin-data-store";
import { useExplorerUrlSync } from "@/hooks/use-explorer-url-sync";
import { getExplorerSelectionLabel } from "@/lib/explorer-selection";
import { useExplorerStore } from "@/store/use-explorer-store";
import type { InventoryUnit, TowerCode } from "@/types";

export function ExplorerClient() {
  useExplorerUrlSync();
  const fullscreenRef = useRef<HTMLDivElement>(null);
  const [visitUnit, setVisitUnit] = useState<InventoryUnit | null>(null);

  const selection = useExplorerStore((state) => state.selection);
  const hydrated = useExplorerStore((state) => state.hydrated);
  const night = useExplorerStore((state) => state.night);
  const autoRotate = useExplorerStore((state) => state.autoRotate);
  const cameraView = useExplorerStore((state) => state.cameraView);
  const cameraResetToken = useExplorerStore((state) => state.cameraResetToken);
  const setTower = useExplorerStore((state) => state.setTower);
  const setFloor = useExplorerStore((state) => state.setFloor);
  const setUnit = useExplorerStore((state) => state.setUnit);
  const setIsolatedFloor = useExplorerStore((state) => state.setIsolatedFloor);
  const setNight = useExplorerStore((state) => state.setNight);
  const setAutoRotate = useExplorerStore((state) => state.setAutoRotate);
  const setCameraView = useExplorerStore((state) => state.setCameraView);
  const resetCamera = useExplorerStore((state) => state.resetCamera);
  const resetSelection = useExplorerStore((state) => state.resetSelection);

  const inventoryUnits = useAdminDataStore((state) => state.inventoryUnits);
  const selectedUnit = selection.unitId
    ? (inventoryUnits.find((unit) => unit.id === selection.unitId) ?? null)
    : null;
  const tower = getTowerByCode(selection.tower);
  const counts = getInventoryAvailabilityCounts(
    inventoryUnits.filter((unit) => unit.towerCode === selection.tower),
  );

  const selectTower = (code: TowerCode) => setTower(code);
  const selectFloor = (code: TowerCode, floor: number) => {
    setTower(code);
    setFloor(floor);
  };

  return (
    <div ref={fullscreenRef} className="bg-midnight text-ivory fullscreen:overflow-auto">
      <section className="border-b border-white/10 pb-10 pt-36 sm:pt-44">
        <Container>
          <Reveal>
            <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-8">
                <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.34em] text-champagne">
                  Elevora Sky Gardens · 3D explorer
                </p>
                <h1 className="mt-6 font-display text-[clamp(3.2rem,7vw,6.5rem)] leading-[0.96] [text-wrap:balance]">
                  Three towers.
                  <span className="block text-champagne">240 possibilities.</span>
                </h1>
                <p className="mt-7 max-w-2xl text-base leading-8 text-ivory/65 sm:text-lg">
                  A fictional 20-storey development in Kokapet with four
                  residences per floor. Rotate, pan, zoom, isolate a floor and
                  select any apartment to synchronise the scene, details and
                  shareable URL.
                </p>
              </div>
              <div className="lg:col-span-4">
                <div className="border border-white/12 bg-white/[0.035] p-6">
                  <p className="font-sans text-[9px] font-semibold uppercase tracking-[0.26em] text-stone">
                    Current shared selection
                  </p>
                  <p className="mt-3 font-display text-2xl text-ivory">
                    {getExplorerSelectionLabel(selection)}
                  </p>
                  <p className="mt-3 flex items-start gap-2 text-[10px] leading-5 text-ivory/45">
                    <Link2
                      aria-hidden="true"
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne"
                    />
                    The URL updates with every selection. Reload it to restore
                    the same tower, floor and apartment.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-5"
                    onClick={() => setUnit("A-12-03")}
                  >
                    <MousePointer2 aria-hidden="true" className="h-3.5 w-3.5" />
                    Select A-12-03
                  </Button>
                </div>
              </div>
            </div>
          </Reveal>
        </Container>
      </section>

      <Container className="py-8 sm:py-10">
        <ExplorerToolbar
          tower={selection.tower}
          cameraView={cameraView}
          night={night}
          autoRotate={autoRotate}
          isolatedFloor={selection.isolatedFloor}
          fullscreenTargetRef={fullscreenRef}
          onTowerChange={selectTower}
          onCameraViewChange={setCameraView}
          onNightChange={setNight}
          onAutoRotateChange={setAutoRotate}
          onResetCamera={resetCamera}
          onToggleIsolation={() =>
            setIsolatedFloor(
              selection.isolatedFloor === selection.floor
                ? null
                : selection.floor,
            )
          }
        />

        <div className="mt-4 flex flex-col gap-4 border border-white/12 bg-white/[0.035] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <AvailabilityLegend />
          <p className="font-sans text-[9px] uppercase tracking-[0.2em] text-stone">
            Tower {selection.tower}: {counts.available} available · {counts.sold} sold · {counts.reserved} reserved · {counts.unavailable} unavailable
          </p>
        </div>

        <div className="mt-4 grid gap-4 xl:grid-cols-12">
          <div className="min-h-[620px] xl:col-span-8">
            <ExplorerCanvas
              selection={selection}
              night={night}
              autoRotate={autoRotate}
              cameraView={cameraView}
              cameraResetToken={cameraResetToken}
              onTowerSelect={selectTower}
              onFloorSelect={selectFloor}
              onUnitSelect={setUnit}
            />
          </div>
          <div className="max-h-[760px] min-h-[620px] xl:col-span-4">
            <ExplorerUnitList
              selection={selection}
              onTowerChange={selectTower}
              onFloorChange={setFloor}
              onUnitSelect={setUnit}
              onToggleIsolation={setIsolatedFloor}
            />
          </div>
        </div>

        <div className="mt-4">
          <ExplorerUnitPanel
            unit={selectedUnit}
            onScheduleVisit={setVisitUnit}
          />
        </div>

        <div className="mt-8 flex flex-col gap-5 border border-white/12 bg-white/[0.035] p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-champagne/40 text-champagne">
              <Layers3 aria-hidden="true" className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-2xl text-ivory">
                {tower.name} · {tower.totalFloors} floors · 80 residences
              </p>
              <p className="mt-2 max-w-2xl text-xs leading-6 text-ivory/50">
                Inventory is generated deterministically with stable IDs such as
                A-12-03. Four apartments per floor, 80 per tower and 240 in
                total. Selection is mirrored in the URL and available as an
                accessible list at every viewport size.
              </p>
            </div>
          </div>
          <Button type="button" variant="outline" onClick={resetSelection}>
            <Building2 aria-hidden="true" className="h-4 w-4" />
            Reset selection
          </Button>
        </div>

        {!hydrated ? (
          <p role="status" className="mt-4 text-xs text-ivory/45">
            Restoring the selected tower, floor and apartment from the URL…
          </p>
        ) : null}
      </Container>

      {visitUnit ? (
        <ScheduleVisitDialog
          unit={visitUnit}
          open={Boolean(visitUnit)}
          onOpenChange={(open) => {
            if (!open) setVisitUnit(null);
          }}
        />
      ) : null}
    </div>
  );
}

export default ExplorerClient;