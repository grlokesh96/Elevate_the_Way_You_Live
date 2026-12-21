import type { DimensionedRoom } from "@/types/floor-plan";

export interface WallSegment {
  id: string;
  position: [number, number, number];
  size: [number, number, number];
}

export const FLOOR_PLAN_WALL_HEIGHT = 3.1;
export const FLOOR_PLAN_WALL_THICKNESS = 0.18;

/**
 * Shared 3D geometry derived from the same foot-based room rectangle used by
 * the 2D SVG renderer. This keeps both representations dimensionally aligned.
 */
export function getRoomFloorGeometry(room: DimensionedRoom) {
  return {
    center: [
      room.rect.x + room.rect.width / 2,
      0.06,
      room.rect.z + room.rect.depth / 2,
    ] as [number, number, number],
    size: [room.rect.width, 0.12, room.rect.depth] as [number, number, number],
  };
}

export function getRoomWallSegments(room: DimensionedRoom): WallSegment[] {
  const { x, z, width, depth } = room.rect;
  const cx = x + width / 2;
  const cz = z + depth / 2;

  return [
    {
      id: `${room.id}-north`,
      position: [cx, FLOOR_PLAN_WALL_HEIGHT / 2, z],
      size: [width, FLOOR_PLAN_WALL_HEIGHT, FLOOR_PLAN_WALL_THICKNESS],
    },
    {
      id: `${room.id}-south`,
      position: [cx, FLOOR_PLAN_WALL_HEIGHT / 2, z + depth],
      size: [width, FLOOR_PLAN_WALL_HEIGHT, FLOOR_PLAN_WALL_THICKNESS],
    },
    {
      id: `${room.id}-west`,
      position: [x, FLOOR_PLAN_WALL_HEIGHT / 2, cz],
      size: [FLOOR_PLAN_WALL_THICKNESS, FLOOR_PLAN_WALL_HEIGHT, depth],
    },
    {
      id: `${room.id}-east`,
      position: [x + width, FLOOR_PLAN_WALL_HEIGHT / 2, cz],
      size: [FLOOR_PLAN_WALL_THICKNESS, FLOOR_PLAN_WALL_HEIGHT, depth],
    },
  ];
}

export function getPlanCameraTarget(
  width: number,
  depth: number,
  level: 0 | 1,
): [number, number, number] {
  return [width / 2, level * 3.4, depth / 2];
}
