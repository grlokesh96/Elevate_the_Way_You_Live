"use client";

import { Check, RotateCcw, Save, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  CUSTOMIZATION_DISCLAIMER,
  FLOORING_OPTIONS,
  FURNITURE_STYLES,
  LIGHTING_MODES,
  WALL_COLORS,
} from "@/constants/virtual-tour";
import { formatInr, cn } from "@/lib/utils";
import type { CustomizationEstimate } from "@/types/virtual-tour";
import type {
  FlooringId,
  FurnitureStyleId,
  LightingModeId,
  WallColorId,
} from "@/types/virtual-tour";

export function TourCustomizer({
  wallColor,
  flooring,
  furnitureStyle,
  lighting,
  estimate,
  savedAt,
  comparisonMode,
  onChangeWall,
  onChangeFlooring,
  onChangeFurniture,
  onChangeLighting,
  onSave,
  onReset,
  onToggleCompare,
}: {
  wallColor: WallColorId;
  flooring: FlooringId;
  furnitureStyle: FurnitureStyleId;
  lighting: LightingModeId;
  estimate: CustomizationEstimate;
  savedAt: string | null;
  comparisonMode: "single" | "compare";
  onChangeWall: (value: WallColorId) => void;
  onChangeFlooring: (value: FlooringId) => void;
  onChangeFurniture: (value: FurnitureStyleId) => void;
  onChangeLighting: (value: LightingModeId) => void;
  onSave: () => void;
  onReset: () => void;
  onToggleCompare: () => void;
}) {
  return (
    <div className="border border-white/12 bg-white/[0.035] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[9px] font-semibold uppercase tracking-[0.26em] text-champagne">
            Interior customization
          </p>
          <h2 className="mt-2 font-display text-3xl text-ivory">
            Make it yours.
          </h2>
        </div>
        <Sparkles aria-hidden="true" className="h-5 w-5 text-champagne" />
      </div>

      <fieldset className="mt-7">
        <legend className="font-sans text-[9px] font-semibold uppercase tracking-[0.24em] text-stone">
          Wall colour
        </legend>
        <div className="mt-3 grid grid-cols-5 gap-2">
          {(Object.keys(WALL_COLORS) as WallColorId[]).map((id) => {
            const option = WALL_COLORS[id];
            const selected = wallColor === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeWall(id)}
                aria-pressed={selected}
                aria-label={`${option.label} wall colour`}
                className={cn(
                  "group flex flex-col items-center gap-2 border p-2 transition-colors",
                  selected
                    ? "border-champagne bg-champagne/10"
                    : "border-white/12 hover:border-champagne/60",
                )}
              >
                <span
                  className="h-9 w-full border border-black/15"
                  style={{ backgroundColor: option.value }}
                />
                <span className="text-[8px] uppercase tracking-[0.14em] text-ivory/70">
                  {option.label}
                </span>
                {selected ? (
                  <Check aria-hidden="true" className="h-3 w-3 text-champagne" />
                ) : null}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="mt-7">
        <legend className="font-sans text-[9px] font-semibold uppercase tracking-[0.24em] text-stone">
          Flooring
        </legend>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {(Object.keys(FLOORING_OPTIONS) as FlooringId[]).map((id) => {
            const option = FLOORING_OPTIONS[id];
            const selected = flooring === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeFlooring(id)}
                aria-pressed={selected}
                className={cn(
                  "border p-3 text-left transition-colors",
                  selected
                    ? "border-champagne bg-champagne/10"
                    : "border-white/12 hover:border-champagne/60",
                )}
              >
                <span className="block font-display text-lg text-ivory">
                  {option.label}
                </span>
                <span className="mt-1 block text-[10px] leading-5 text-ivory/50">
                  {option.description}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="mt-7">
        <legend className="font-sans text-[9px] font-semibold uppercase tracking-[0.24em] text-stone">
          Furniture
        </legend>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {(Object.keys(FURNITURE_STYLES) as FurnitureStyleId[]).map((id) => {
            const option = FURNITURE_STYLES[id];
            const selected = furnitureStyle === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeFurniture(id)}
                aria-pressed={selected}
                className={cn(
                  "border p-3 text-left transition-colors",
                  selected
                    ? "border-champagne bg-champagne/10"
                    : "border-white/12 hover:border-champagne/60",
                )}
              >
                <span className="block font-display text-lg text-ivory">
                  {option.label}
                </span>
                <span className="mt-1 block text-[10px] leading-5 text-ivory/50">
                  {option.description}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="mt-7">
        <legend className="font-sans text-[9px] font-semibold uppercase tracking-[0.24em] text-stone">
          Lighting
        </legend>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {(Object.keys(LIGHTING_MODES) as LightingModeId[]).map((id) => {
            const option = LIGHTING_MODES[id];
            const selected = lighting === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeLighting(id)}
                aria-pressed={selected}
                className={cn(
                  "border p-3 text-left transition-colors",
                  selected
                    ? "border-champagne bg-champagne/10"
                    : "border-white/12 hover:border-champagne/60",
                )}
              >
                <span className="block font-display text-lg text-ivory">
                  {option.label}
                </span>
                <span className="mt-1 block text-[10px] leading-5 text-ivory/50">
                  {option.description}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-7 border-t border-white/12 pt-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
              Estimated customization cost
            </p>
            <p className="mt-2 font-display text-3xl text-champagne">
              {formatInr(estimate.totalInr)}
            </p>
          </div>
          <span className="border border-champagne/40 px-3 py-1.5 font-sans text-[8px] font-semibold uppercase tracking-[0.2em] text-champagne">
            Illustrative
          </span>
        </div>
        <dl className="mt-4 space-y-2">
          {estimate.lines.map((line) => (
            <div
              key={line.id}
              className="flex items-start justify-between gap-4 text-xs"
            >
              <dt className="text-ivory/55">
                {line.label}
                <span className="block text-[10px] text-ivory/35">
                  {line.description}
                </span>
              </dt>
              <dd className="shrink-0 text-ivory/80">
                {formatInr(line.amountInr)}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-[10px] leading-5 text-ivory/40">
          {CUSTOMIZATION_DISCLAIMER}
        </p>
      </div>

      <div className="mt-7 grid gap-2 sm:grid-cols-2">
        <Button type="button" onClick={onSave}>
          <Save aria-hidden="true" className="h-4 w-4" />
          Save preferences
        </Button>
        <Button type="button" variant="outline" onClick={onReset}>
          <RotateCcw aria-hidden="true" className="h-4 w-4" />
          Reset customization
        </Button>
      </div>
      <Button
        type="button"
        variant="outline"
        className="mt-2 w-full"
        onClick={onToggleCompare}
        aria-pressed={comparisonMode === "compare"}
      >
        {comparisonMode === "compare"
          ? "Exit before / after comparison"
          : "Before / after comparison"}
      </Button>
      <p className="mt-4 text-[10px] leading-5 text-ivory/40">
        Preferences are stored per property and layout in this browser only.
        {savedAt
          ? ` Last saved ${new Date(savedAt).toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            })}.`
          : " Changes are kept locally even before you save."}
      </p>
    </div>
  );
}

export default TourCustomizer;