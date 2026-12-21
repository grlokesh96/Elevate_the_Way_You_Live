"use client";

import { Building2, CheckCircle2, Layers3 } from "lucide-react";

import {
  AVAILABILITY_COLORS,
  AVAILABILITY_LABELS,
  INVENTORY_FLOOR_COUNT,
} from "@/data/inventory";
import { useAdminDataStore } from "@/store/use-admin-data-store";
import {
  getExplorerSelectionLabel,
  isUnitHighlighted,
  type ExplorerSelection,
} from "@/lib/explorer-selection";
import { cn, formatInrCrore } from "@/lib/utils";
import type { TowerCode } from "@/types";

export function ExplorerUnitList({
  selection,
  onTowerChange,
  onFloorChange,
  onUnitSelect,
  onToggleIsolation,
}: {
  selection: ExplorerSelection;
  onTowerChange: (tower: TowerCode) => void;
  onFloorChange: (floor: number) => void;
  onUnitSelect: (unitId: string) => void;
  onToggleIsolation: (floor: number | null) => void;
}) {
  const units = useAdminDataStore((state) => state.inventoryUnits).filter(
    (unit) =>
      unit.towerCode === selection.tower &&
      unit.floorNumber === selection.floor,
  );

  return (
    <section
      aria-label="Accessible tower, floor and apartment selection"
      className="flex h-full flex-col border border-white/12 bg-white/[0.035]"
    >
      <div className="border-b border-white/12 p-5 sm:p-6">
        <p className="font-sans text-[9px] font-semibold uppercase tracking-[0.26em] text-champagne">
          Accessible inventory
        </p>
        <h2 className="mt-2 font-display text-3xl text-ivory">
          Select a residence
        </h2>
        <p className="mt-2 text-xs leading-6 text-ivory/55">
          {getExplorerSelectionLabel(selection)}. This list and the 3D scene
          share one selection state and URL.
        </p>
      </div>

      <div className="border-b border-white/12 p-5 sm:p-6">
        <p className="font-sans text-[9px] font-semibold uppercase tracking-[0.24em] text-stone">
          Tower
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Select tower">
          {(["A", "B", "C"] as TowerCode[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => onTowerChange(code)}
              aria-pressed={selection.tower === code}
              className={cn(
                "h-11 border font-sans text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors",
                selection.tower === code
                  ? "border-champagne bg-champagne text-midnight"
                  : "border-white/15 text-ivory/70 hover:border-champagne hover:text-champagne",
              )}
            >
              {code}
            </button>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <p className="font-sans text-[9px] font-semibold uppercase tracking-[0.24em] text-stone">
            Floor {selection.floor} of {INVENTORY_FLOOR_COUNT}
          </p>
          <button
            type="button"
            onClick={() =>
              onToggleIsolation(
                selection.isolatedFloor === selection.floor
                  ? null
                  : selection.floor,
              )
            }
            aria-pressed={selection.isolatedFloor === selection.floor}
            className="inline-flex items-center gap-2 font-sans text-[9px] uppercase tracking-[0.18em] text-champagne hover:text-ivory"
          >
            <Layers3 aria-hidden="true" className="h-3.5 w-3.5" />
            {selection.isolatedFloor === selection.floor
              ? "Show all floors"
              : "Isolate floor"}
          </button>
        </div>
        <div
          className="mt-3 grid grid-cols-5 gap-1.5"
          role="group"
          aria-label="Select floor"
        >
          {Array.from({ length: INVENTORY_FLOOR_COUNT }, (_, index) => index + 1).map(
            (floor) => (
              <button
                key={floor}
                type="button"
                onClick={() => onFloorChange(floor)}
                aria-pressed={selection.floor === floor}
                aria-label={`Floor ${floor}`}
                className={cn(
                  "h-9 border font-sans text-[10px] transition-colors",
                  selection.floor === floor
                    ? "border-champagne bg-champagne text-midnight"
                    : "border-white/12 text-ivory/60 hover:border-champagne hover:text-champagne",
                )}
              >
                {floor}
              </button>
            ),
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="font-sans text-[9px] font-semibold uppercase tracking-[0.24em] text-stone">
            Floor {selection.floor} residences
          </p>
          <Building2 aria-hidden="true" className="h-4 w-4 text-stone" />
        </div>
        <ul className="mt-4 space-y-2">
          {units.map((unit) => {
            const selected = isUnitHighlighted(unit.id, selection);
            return (
              <li key={unit.id}>
                <button
                  type="button"
                  onClick={() => onUnitSelect(unit.id)}
                  aria-pressed={selected}
                  aria-label={`${unit.id}, ${unit.configuration}, ${AVAILABILITY_LABELS[unit.status]}`}
                  data-unit-id={unit.id}
                  className={cn(
                    "w-full border p-4 text-left transition-colors",
                    selected
                      ? "border-champagne bg-champagne/15"
                      : "border-white/12 hover:border-champagne/55",
                  )}
                >
                  <span className="flex items-start justify-between gap-3">
                    <span>
                      <span className="flex items-center gap-2 font-display text-2xl text-ivory">
                        {unit.id}
                        {selected ? (
                          <CheckCircle2
                            aria-hidden="true"
                            className="h-4 w-4 text-champagne"
                          />
                        ) : null}
                      </span>
                      <span className="mt-1 block text-xs text-ivory/55">
                        {unit.configuration} · {unit.facing}
                      </span>
                    </span>
                    <span
                      className="inline-flex items-center gap-1.5 font-sans text-[9px] font-semibold uppercase tracking-[0.18em]"
                      style={{ color: AVAILABILITY_COLORS[unit.status] }}
                    >
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor: AVAILABILITY_COLORS[unit.status],
                        }}
                      />
                      {AVAILABILITY_LABELS[unit.status]}
                    </span>
                  </span>
                  <span className="mt-3 flex items-center justify-between gap-3 text-xs">
                    <span className="text-ivory/55">
                      {unit.builtUpAreaSqft.toLocaleString("en-IN")} sq. ft.
                    </span>
                    <span className="font-sans text-champagne">
                      {formatInrCrore(unit.priceInr)}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function AvailabilityLegend() {
  return (
    <ul
      className="flex flex-wrap gap-x-6 gap-y-3"
      aria-label="Apartment availability legend"
    >
      {(
        ["available", "sold", "reserved", "unavailable"] as const
      ).map((status) => (
        <li
          key={status}
          className="flex items-center gap-2 font-sans text-[9px] font-semibold uppercase tracking-[0.2em] text-ivory/70"
        >
          <span
            aria-hidden="true"
            className="h-3 w-3 rounded-full"
            style={{ backgroundColor: AVAILABILITY_COLORS[status] }}
          />
          {AVAILABILITY_LABELS[status]}
        </li>
      ))}
    </ul>
  );
}

export default ExplorerUnitList;