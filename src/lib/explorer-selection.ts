import type { TowerCode } from "@/types";
import {
  INVENTORY_FLOOR_COUNT,
  INVENTORY_TOWER_CODES,
  getInventoryUnitById,
} from "@/data/inventory";

export type CameraView =
  | "perspective"
  | "aerial"
  | "front"
  | "side"
  | "top";

export interface ExplorerSelection {
  tower: TowerCode;
  floor: number;
  unitId: string | null;
  isolatedFloor: number | null;
}

export const DEFAULT_EXPLORER_SELECTION: ExplorerSelection = {
  tower: "A",
  floor: 12,
  unitId: null,
  isolatedFloor: null,
};

export const CAMERA_VIEW_LABELS: Record<CameraView, string> = {
  perspective: "Perspective",
  aerial: "Aerial view",
  front: "Front view",
  side: "Side view",
  top: "Top view",
};

export const CAMERA_VIEWS: CameraView[] = [
  "perspective",
  "aerial",
  "front",
  "side",
  "top",
];

function isTowerCode(value: string | null): value is TowerCode {
  return value === "A" || value === "B" || value === "C";
}

function isCameraView(value: string | null): value is CameraView {
  return (
    value === "perspective" ||
    value === "aerial" ||
    value === "front" ||
    value === "side" ||
    value === "top"
  );
}

function clampFloor(value: number): number {
  return Math.min(INVENTORY_FLOOR_COUNT, Math.max(1, value));
}

export function parseFloorParam(value: string | null): number | null {
  if (!value) return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > INVENTORY_FLOOR_COUNT) {
    return null;
  }
  return parsed;
}

export function parseExplorerSelection(
  params: URLSearchParams,
): ExplorerSelection {
  const unitParam = params.get("unit");
  const unit = unitParam ? getInventoryUnitById(unitParam) : undefined;

  if (unit) {
    return {
      tower: unit.towerCode,
      floor: unit.floorNumber,
      unitId: unit.id,
      isolatedFloor: parseFloorParam(params.get("isolate")),
    };
  }

  const towerParam = params.get("tower")?.toUpperCase() ?? null;
  const tower = isTowerCode(towerParam) ? towerParam : "A";
  const floor = parseFloorParam(params.get("floor")) ?? 12;

  return {
    tower,
    floor: clampFloor(floor),
    unitId: null,
    isolatedFloor: parseFloorParam(params.get("isolate")),
  };
}

export function selectionToSearchParams(
  selection: ExplorerSelection,
): URLSearchParams {
  const params = new URLSearchParams();
  params.set("tower", selection.tower);
  params.set("floor", String(selection.floor));
  if (selection.unitId) params.set("unit", selection.unitId);
  if (selection.isolatedFloor !== null) {
    params.set("isolate", String(selection.isolatedFloor));
  }
  return params;
}

export function buildExplorerUrl(
  pathname: string,
  selection: ExplorerSelection,
): string {
  const query = selectionToSearchParams(selection).toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function isUnitHighlighted(
  unitId: string,
  selection: ExplorerSelection,
): boolean {
  return selection.unitId === unitId;
}

export function isFloorVisible(
  tower: TowerCode,
  floor: number,
  selection: ExplorerSelection,
): boolean {
  if (selection.isolatedFloor !== null) {
    return selection.tower === tower && selection.isolatedFloor === floor;
  }
  return true;
}

export function getExplorerSelectionLabel(selection: ExplorerSelection): string {
  const tower = `Tower ${selection.tower}`;
  const floor = `Floor ${selection.floor}`;
  const unit = selection.unitId ? ` · ${selection.unitId}` : "";
  const isolated =
    selection.isolatedFloor !== null
      ? ` · Floor ${selection.isolatedFloor} isolated`
      : "";
  return `${tower} · ${floor}${unit}${isolated}`;
}

export function getTowerSelectionCount(tower: TowerCode): number {
  return INVENTORY_TOWER_CODES.includes(tower) ? 80 : 0;
}
