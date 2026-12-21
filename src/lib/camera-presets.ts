import { INVENTORY_TOWERS } from "@/data/inventory";
import type { CameraView } from "@/lib/explorer-selection";
import type { TowerCode } from "@/types";

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

export function getTowerPosition(towerCode: TowerCode): [number, number] {
  return INVENTORY_TOWERS.find((tower) => tower.code === towerCode)!.position;
}

export function getCameraPose(
  view: CameraView,
  tower: TowerCode,
): CameraPose {
  const [towerX, towerZ] = getTowerPosition(tower);

  switch (view) {
    case "aerial":
      return { position: [30, 46, 34], target: [0, 0, 0] };
    case "front":
      return {
        position: [towerX, 11.5, towerZ + 32],
        target: [towerX, 7, towerZ],
      };
    case "side":
      return {
        position: [towerX + 34, 11.5, towerZ],
        target: [towerX, 7, towerZ],
      };
    case "top":
      return { position: [0, 66, 0.01], target: [0, 0, 0] };
    default:
      return { position: [37, 25, 43], target: [0, 6, 0] };
  }
}
