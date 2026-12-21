import type { FloorPlanLayoutId, FloorPlanView, FurnishingMode } from "@/types/floor-plan";
import { LAYOUT_IDS } from "@/types/floor-plan";
import type { TowerCode } from "@/types";

export interface FloorPlanUrlState {
  layoutId: FloorPlanLayoutId;
  view: FloorPlanView;
  furnishing: FurnishingMode;
  selectedRoomId: string | null;
  level: 0 | 1;
  zoom: number;
  unitId: string | null;
  tower: TowerCode | null;
  floor: number | null;
}

function isLayoutId(value: string | null): value is FloorPlanLayoutId {
  return value !== null && LAYOUT_IDS.includes(value as FloorPlanLayoutId);
}

function isView(value: string | null): value is FloorPlanView {
  return value === "2d" || value === "3d";
}

function isFurnishing(value: string | null): value is FurnishingMode {
  return value === "furnished" || value === "unfurnished";
}

function isTower(value: string | null): value is TowerCode {
  return value === "A" || value === "B" || value === "C";
}

export function parseFloorPlanUrl(
  params: URLSearchParams,
): FloorPlanUrlState {
  const zoomValue = Number(params.get("zoom") ?? "1");
  const levelValue = Number(params.get("level") ?? "0");
  const floorValue = Number(params.get("floor") ?? "0");
  const towerParam = params.get("tower")?.toUpperCase() ?? null;

  return {
    layoutId: isLayoutId(params.get("layout")) ? (params.get("layout") as FloorPlanLayoutId) : "3bhk-signature",
    view: isView(params.get("view")) ? (params.get("view") as FloorPlanView) : "2d",
    furnishing: isFurnishing(params.get("furnishing"))
      ? (params.get("furnishing") as FurnishingMode)
      : "furnished",
    selectedRoomId: params.get("room"),
    level: levelValue === 1 ? 1 : 0,
    zoom:
      Number.isFinite(zoomValue) && zoomValue >= 1 && zoomValue <= 3
        ? Math.round(zoomValue * 100) / 100
        : 1,
    unitId: params.get("unit"),
    tower: isTower(towerParam) ? towerParam : null,
    floor:
      Number.isInteger(floorValue) && floorValue >= 1 && floorValue <= 20
        ? floorValue
        : null,
  };
}

export function serializeFloorPlanUrl(
  state: FloorPlanUrlState,
): URLSearchParams {
  const params = new URLSearchParams();
  params.set("layout", state.layoutId);
  params.set("view", state.view);
  params.set("furnishing", state.furnishing);
  if (state.selectedRoomId) params.set("room", state.selectedRoomId);
  if (state.level === 1) params.set("level", "1");
  if (state.zoom !== 1) params.set("zoom", String(state.zoom));
  if (state.unitId) params.set("unit", state.unitId);
  if (state.tower) params.set("tower", state.tower);
  if (state.floor) params.set("floor", String(state.floor));
  return params;
}

export function buildFloorPlanUrl(
  pathname: string,
  state: FloorPlanUrlState,
): string {
  return `${pathname}?${serializeFloorPlanUrl(state).toString()}`;
}

export function getFloorPlanUrlState(
  state: FloorPlanUrlState,
): FloorPlanUrlState {
  return {
    ...state,
    selectedRoomId: state.selectedRoomId ?? null,
  };
}
