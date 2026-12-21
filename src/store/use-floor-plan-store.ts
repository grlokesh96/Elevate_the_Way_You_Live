"use client";

import { create } from "zustand";

import type {
  FloorPlanLayoutId,
  FloorPlanView,
  FurnishingMode,
} from "@/types/floor-plan";
import type { TowerCode } from "@/types";

interface FloorPlanState {
  layoutId: FloorPlanLayoutId;
  view: FloorPlanView;
  furnishing: FurnishingMode;
  selectedRoomId: string | null;
  level: 0 | 1;
  zoom: number;
  panX: number;
  panY: number;
  unitId: string | null;
  tower: TowerCode | null;
  floor: number | null;
  hydrated: boolean;
  setLayout: (layoutId: FloorPlanLayoutId) => void;
  setView: (view: FloorPlanView) => void;
  setFurnishing: (furnishing: FurnishingMode) => void;
  toggleFurnishing: () => void;
  selectRoom: (roomId: string | null) => void;
  setLevel: (level: 0 | 1) => void;
  setZoom: (zoom: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  setPan: (x: number, y: number) => void;
  hydrate: (state: Partial<FloorPlanState>) => void;
}

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 3;

export const useFloorPlanStore = create<FloorPlanState>()((set) => ({
  layoutId: "3bhk-signature",
  view: "2d",
  furnishing: "furnished",
  selectedRoomId: null,
  level: 0,
  zoom: 1,
  panX: 0,
  panY: 0,
  unitId: null,
  tower: null,
  floor: null,
  hydrated: false,
  setLayout: (layoutId) =>
    set({ layoutId, selectedRoomId: null, level: 0, zoom: 1, panX: 0, panY: 0 }),
  setView: (view) => set({ view }),
  setFurnishing: (furnishing) => set({ furnishing }),
  toggleFurnishing: () =>
    set((state) => ({
      furnishing: state.furnishing === "furnished" ? "unfurnished" : "furnished",
    })),
  selectRoom: (selectedRoomId) => set({ selectedRoomId }),
  setLevel: (level) => set({ level, selectedRoomId: null }),
  setZoom: (zoom) =>
    set({
      zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom)),
    }),
  zoomIn: () =>
    set((state) => ({
      zoom: Math.min(MAX_ZOOM, Math.round((state.zoom + 0.25) * 100) / 100),
    })),
  zoomOut: () =>
    set((state) => ({
      zoom: Math.max(MIN_ZOOM, Math.round((state.zoom - 0.25) * 100) / 100),
    })),
  resetView: () => set({ zoom: 1, panX: 0, panY: 0 }),
  setPan: (panX, panY) => set({ panX, panY }),
  hydrate: (state) => set((current) => ({ ...current, ...state, hydrated: true })),
}));

export default useFloorPlanStore;