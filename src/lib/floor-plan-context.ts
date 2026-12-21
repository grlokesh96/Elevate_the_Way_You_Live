import { getInventoryUnitById } from "@/data/inventory";
import { getListingById, getListingBySlug } from "@/data/demo-data";
import {
  getFloorPlanOrDefault,
  resolveFloorPlanIdForInventoryUnit,
  resolveFloorPlanIdForListing,
} from "@/data/floor-plans";
import type { TowerCode } from "@/types";
import type {
  DimensionedFloorPlan,
  FloorPlanLayoutId,
} from "@/types/floor-plan";

export interface FloorPlanContext {
  unitId: string | null;
  unitLabel: string;
  layoutId: FloorPlanLayoutId;
  tower: TowerCode | null;
  floor: number | null;
  priceInr: number | null;
  source: "inventory" | "listing" | "standalone";
  plan: DimensionedFloorPlan;
}

export function resolveFloorPlanContext(
  unitId: string | null,
  requestedLayout?: string | null,
): FloorPlanContext {
  const inventoryUnit = unitId ? getInventoryUnitById(unitId) : undefined;

  if (inventoryUnit) {
    const layoutId = resolveFloorPlanIdForInventoryUnit(
      inventoryUnit.sequence,
      inventoryUnit.configuration,
    );
    return {
      unitId: inventoryUnit.id,
      unitLabel: `Sky Gardens · Unit ${inventoryUnit.id}`,
      layoutId,
      tower: inventoryUnit.towerCode,
      floor: inventoryUnit.floorNumber,
      priceInr: inventoryUnit.priceInr,
      source: "inventory",
      plan: getFloorPlanOrDefault(layoutId),
    };
  }

  const listing = unitId
    ? (getListingBySlug(unitId) ?? getListingById(unitId))
    : undefined;

  if (listing) {
    const layoutId = resolveFloorPlanIdForListing(
      listing.bedrooms,
      listing.category,
    );
    return {
      unitId: listing.id,
      unitLabel: listing.title,
      layoutId,
      tower: null,
      floor: null,
      priceInr: listing.priceInr,
      source: "listing",
      plan: getFloorPlanOrDefault(layoutId),
    };
  }

  const fallbackLayout = getFloorPlanOrDefault(requestedLayout);
  return {
    unitId: null,
    unitLabel: "Standalone demonstration layout",
    layoutId: fallbackLayout.id,
    tower: null,
    floor: null,
    priceInr: null,
    source: "standalone",
    plan: fallbackLayout,
  };
}

export function getFloorPlanLink({
  unitId,
  layoutId,
  tower,
  floor,
  view = "2d",
  roomId,
}: {
  unitId?: string | null;
  layoutId: FloorPlanLayoutId;
  tower?: TowerCode | null;
  floor?: number | null;
  view?: "2d" | "3d";
  roomId?: string | null;
}): string {
  const params = new URLSearchParams();
  params.set("layout", layoutId);
  params.set("view", view);
  if (unitId) params.set("unit", unitId);
  if (tower) params.set("tower", tower);
  if (floor) params.set("floor", String(floor));
  if (roomId) params.set("room", roomId);
  return `/floor-plans?${params.toString()}`;
}
