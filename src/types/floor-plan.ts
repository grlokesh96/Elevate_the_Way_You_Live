import type { RoomType } from "@/types";

export type FloorPlanLayoutId =
  | "1bhk-compact"
  | "2bhk-classic"
  | "3bhk-signature"
  | "4bhk-grand"
  | "duplex-atelier"
  | "penthouse-sky";

export type FloorPlanView = "2d" | "3d";
export type FurnishingMode = "furnished" | "unfurnished";

export interface RoomRect {
  /** X coordinate in feet from the layout's west wall. */
  x: number;
  /** Z coordinate in feet from the layout's north wall. */
  z: number;
  /** Width along the X axis, in feet. */
  width: number;
  /** Depth along the Z axis, in feet. */
  depth: number;
}

export interface DimensionedRoom {
  id: string;
  name: string;
  type: RoomType;
  rect: RoomRect;
  /** Floor level: 0 for ground, 1 for the upper duplex/penthouse level. */
  level: 0 | 1;
  /** True for bedrooms, bathrooms, study, lounge and utility. */
  enclosed: boolean;
}

export interface FloorPlanDoor {
  id: string;
  roomId: string;
  /** Door centre position along the room's wall. */
  x: number;
  z: number;
  width: number;
  orientation: "horizontal" | "vertical";
}

export interface FloorPlanWindow {
  id: string;
  roomId: string;
  x: number;
  z: number;
  width: number;
  orientation: "horizontal" | "vertical";
}

export interface DimensionedFloorPlan {
  id: FloorPlanLayoutId;
  name: string;
  configuration: string;
  description: string;
  bedrooms: number;
  bathrooms: number;
  /** Overall external width in feet. */
  width: number;
  /** Overall external depth in feet. */
  depth: number;
  /** Number of floors represented by this layout. */
  levels: 1 | 2;
  /** Carpet area calculated from the same room rectangles. */
  carpetAreaSqft: number;
  /** Built-up area calculated from carpet + wall allowance. */
  builtUpAreaSqft: number;
  rooms: DimensionedRoom[];
  doors: FloorPlanDoor[];
  windows: FloorPlanWindow[];
}

export function getRoomAreaSqft(room: DimensionedRoom): number {
  return Math.round(room.rect.width * room.rect.depth * 100) / 100;
}

export function getRoomDimensionLabel(room: DimensionedRoom): string {
  const format = (value: number) => {
    const feet = Math.floor(value);
    const inches = Math.round((value - feet) * 12);
    if (inches === 0) return `${feet} ft`;
    if (inches === 12) return `${feet + 1} ft`;
    return `${feet} ft ${inches} in`;
  };

  return `${format(room.rect.width)} × ${format(room.rect.depth)}`;
}

export function getRoomCentre(
  room: DimensionedRoom,
): { x: number; z: number } {
  return {
    x: room.rect.x + room.rect.width / 2,
    z: room.rect.z + room.rect.depth / 2,
  };
}

export function isPointInRoom(
  room: DimensionedRoom,
  x: number,
  z: number,
): boolean {
  return (
    x >= room.rect.x &&
    x <= room.rect.x + room.rect.width &&
    z >= room.rect.z &&
    z <= room.rect.z + room.rect.depth
  );
}

export function getRoomById(
  plan: DimensionedFloorPlan,
  roomId: string,
): DimensionedRoom | undefined {
  return plan.rooms.find((room) => room.id === roomId);
}

export const LAYOUT_IDS: FloorPlanLayoutId[] = [
  "1bhk-compact",
  "2bhk-classic",
  "3bhk-signature",
  "4bhk-grand",
  "duplex-atelier",
  "penthouse-sky",
];