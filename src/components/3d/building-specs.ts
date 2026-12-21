export interface BuildingTowerSpec {
  id: string;
  name: string;
  floors: number;
  position: [number, number];
  width?: number;
  depth?: number;
  rotation?: number;
}

export interface BuildingUnitMarker {
  id: string;
  unitNumber: string;
  status: "available" | "reserved" | "sold" | "unavailable";
  index: number;
  count: number;
}

/**
 * Reusable procedural tower layout. Phase 03 can import these specs or provide
 * its own without rebuilding the geometry.
 */
export const HERO_BUILDING_TOWERS: BuildingTowerSpec[] = [
  {
    id: "hero-elevora-tower",
    name: "The Elevora Residence",
    floors: 16,
    position: [0, 0],
    width: 7.2,
    depth: 5.2,
  },
];

export const PROPERTY_PREVIEW_TOWERS: BuildingTowerSpec[] = [
  {
    id: "preview-residence-tower",
    name: "Residence Preview",
    floors: 10,
    position: [0, 0],
    width: 6.6,
    depth: 5,
  },
];

export const VILLA_PREVIEW_TOWERS: BuildingTowerSpec[] = [
  {
    id: "preview-villa",
    name: "Villa Preview",
    floors: 3,
    position: [0, 0],
    width: 8.4,
    depth: 6.6,
    rotation: -0.18,
  },
];

export const AURUM_BUILDING_TOWERS: BuildingTowerSpec[] = [
  {
    id: "tower-aurum-sky-a",
    name: "Tower A · Horizon",
    floors: 18,
    position: [-4.2, 0],
    width: 6.8,
    depth: 5,
  },
  {
    id: "tower-aurum-sky-b",
    name: "Tower B · Meridian",
    floors: 14,
    position: [4.1, -1.4],
    width: 6.2,
    depth: 4.8,
    rotation: -0.12,
  },
];