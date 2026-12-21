"use client";

import { create } from "zustand";

import {
  CAMERA_VIEWS,
  DEFAULT_EXPLORER_SELECTION,
  type CameraView,
  type ExplorerSelection,
} from "@/lib/explorer-selection";
import { getInventoryUnitById } from "@/data/inventory";

interface ExplorerState {
  selection: ExplorerSelection;
  hydrated: boolean;
  night: boolean;
  autoRotate: boolean;
  cameraView: CameraView;
  cameraResetToken: number;
  hydrate: (selection: ExplorerSelection) => void;
  setTower: (tower: ExplorerSelection["tower"]) => void;
  setFloor: (floor: number) => void;
  setUnit: (unitId: string) => void;
  clearUnit: () => void;
  setIsolatedFloor: (floor: number | null) => void;
  setNight: (night: boolean) => void;
  setAutoRotate: (autoRotate: boolean) => void;
  setCameraView: (view: CameraView) => void;
  resetCamera: () => void;
  resetSelection: () => void;
}

export const useExplorerStore = create<ExplorerState>()((set, get) => ({
  selection: DEFAULT_EXPLORER_SELECTION,
  hydrated: false,
  night: false,
  autoRotate: true,
  cameraView: "perspective",
  cameraResetToken: 0,
  hydrate: (selection) => set({ selection, hydrated: true }),
  setTower: (tower) =>
    set((state) => ({
      selection: {
        ...state.selection,
        tower,
        unitId: null,
      },
    })),
  setFloor: (floor) =>
    set((state) => ({
      selection: {
        ...state.selection,
        floor,
        unitId: null,
      },
    })),
  setUnit: (unitId) => {
    const unit = getInventoryUnitById(unitId);
    if (!unit) return;
    set((state) => ({
      selection: {
        ...state.selection,
        tower: unit.towerCode,
        floor: unit.floorNumber,
        unitId: unit.id,
        isolatedFloor:
          state.selection.isolatedFloor !== null
            ? unit.floorNumber
            : state.selection.isolatedFloor,
      },
    }));
  },
  clearUnit: () =>
    set((state) => ({
      selection: { ...state.selection, unitId: null },
    })),
  setIsolatedFloor: (floor) =>
    set((state) => ({
      selection: { ...state.selection, isolatedFloor: floor },
    })),
  setNight: (night) => set({ night }),
  setAutoRotate: (autoRotate) => set({ autoRotate }),
  setCameraView: (view) =>
    set((state) => ({
      cameraView: view,
      cameraResetToken: state.cameraResetToken + 1,
    })),
  resetCamera: () =>
    set((state) => ({
      cameraView: "perspective",
      cameraResetToken: state.cameraResetToken + 1,
    })),
  resetSelection: () =>
    set((state) => ({
      selection: DEFAULT_EXPLORER_SELECTION,
      cameraView: "perspective",
      cameraResetToken: state.cameraResetToken + 1,
    })),
}));

export function cycleCameraView(current: CameraView): CameraView {
  const index = CAMERA_VIEWS.indexOf(current);
  return CAMERA_VIEWS[(index + 1) % CAMERA_VIEWS.length];
}

export { useExplorerStore as default };
