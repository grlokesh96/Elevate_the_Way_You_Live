export type WallColorId = "ivory" | "beige" | "white" | "grey" | "olive-green";

export type FlooringId =
  | "italian-marble"
  | "wooden-flooring"
  | "granite"
  | "ceramic-tiles";

export type FurnitureStyleId =
  | "modern"
  | "contemporary"
  | "minimalist"
  | "luxury";

export type LightingModeId = "morning" | "afternoon" | "sunset" | "night";

export interface VirtualTourPreferences {
  /** Stable property key: inventory unit ID, listing ID, or "standalone". */
  propertyKey: string;
  /** Layout from the Phase 05 dimensioned floor-plan model. */
  layoutId: string;
  wallColor: WallColorId;
  flooring: FlooringId;
  furnitureStyle: FurnitureStyleId;
  lighting: LightingModeId;
  /** ISO timestamp set by the explicit Save preferences action. */
  savedAt: string | null;
  updatedAt: string;
}

export interface TourRoomInfo {
  id: string;
  name: string;
  tourLabel: string;
  type: string;
  dimensions: string;
  areaSqft: number;
  level: 0 | 1;
  features: string[];
}

export interface CustomizationCostLine {
  id: "wall" | "flooring" | "furniture" | "lighting";
  label: string;
  description: string;
  amountInr: number;
}

export interface CustomizationEstimate {
  areaSqft: number;
  lines: CustomizationCostLine[];
  totalInr: number;
  /** Always true for this demonstration estimate. */
  isIllustrative: boolean;
}

export interface TourHotspot {
  roomId: string;
  label: string;
  position: [number, number, number];
  level: 0 | 1;
}

export type TourComparisonMode = "single" | "compare";