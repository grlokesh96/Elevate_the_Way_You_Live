import {
  CUSTOMIZATION_DISCLAIMER,
  FLOORING_OPTIONS,
  FURNITURE_STYLES,
  LIGHTING_MODES,
  TOUR_ROOM_FEATURES,
  TOUR_ROOM_LABELS,
  WALL_COLORS,
} from "@/constants/virtual-tour";
import {
  getRoomAreaSqft,
  getRoomDimensionLabel,
  type DimensionedFloorPlan,
  type DimensionedRoom,
} from "@/types/floor-plan";
import type {
  CustomizationEstimate,
  TourHotspot,
  TourRoomInfo,
  VirtualTourPreferences,
} from "@/types/virtual-tour";

export { CUSTOMIZATION_DISCLAIMER };

const TOUR_PRIORITY: Record<string, number> = {
  foyer: 10,
  living: 20,
  dining: 30,
  kitchen: 40,
  bedroom: 50,
  "bedroom-1": 50,
  "bedroom-2": 60,
  "bedroom-3": 70,
  "bedroom-4": 80,
  bathroom: 90,
  "bathroom-1": 90,
  "bathroom-2": 92,
  "bathroom-3": 94,
  "bathroom-4": 96,
  balcony: 100,
  terrace: 105,
  "pool-terrace": 108,
  utility: 120,
  study: 130,
  lounge: 140,
  stair: 150,
  courtyard: 160,
};

export function getTourRoomLabel(room: DimensionedRoom): string {
  return TOUR_ROOM_LABELS[room.id] ?? room.name;
}

export function getTourRoomFeatures(room: DimensionedRoom): string[] {
  return TOUR_ROOM_FEATURES[room.id] ?? ["Dimensioned space", "Natural/artificial lighting"];
}

export function getTourRooms(
  plan: DimensionedFloorPlan,
): DimensionedRoom[] {
  return [...plan.rooms].sort((a, b) => {
    const priorityA = TOUR_PRIORITY[a.id] ?? 999;
    const priorityB = TOUR_PRIORITY[b.id] ?? 999;
    if (priorityA !== priorityB) return priorityA - priorityB;
    if (a.level !== b.level) return a.level - b.level;
    return a.name.localeCompare(b.name);
  });
}

export function getTourRoomInfo(
  plan: DimensionedFloorPlan,
  roomId: string,
): TourRoomInfo | null {
  const room = plan.rooms.find((item) => item.id === roomId);
  if (!room) return null;

  return {
    id: room.id,
    name: room.name,
    tourLabel: getTourRoomLabel(room),
    type: room.type,
    dimensions: getRoomDimensionLabel(room),
    areaSqft: getRoomAreaSqft(room),
    level: room.level,
    features: getTourRoomFeatures(room),
  };
}

export function getRoomCentre(room: DimensionedRoom) {
  return {
    x: room.rect.x + room.rect.width / 2,
    z: room.rect.z + room.rect.depth / 2,
  };
}

function getSharedBoundaryLength(
  a: DimensionedRoom,
  b: DimensionedRoom,
): number {
  if (a.level !== b.level) return 0;

  const verticalBoundary =
    (a.rect.x + a.rect.width === b.rect.x ||
      b.rect.x + b.rect.width === a.rect.x) &&
    Math.min(a.rect.z + a.rect.depth, b.rect.z + b.rect.depth) -
      Math.max(a.rect.z, b.rect.z);

  if (verticalBoundary && verticalBoundary > 0) return verticalBoundary;

  const horizontalBoundary =
    (a.rect.z + a.rect.depth === b.rect.z ||
      b.rect.z + b.rect.depth === a.rect.z) &&
    Math.min(a.rect.x + a.rect.width, b.rect.x + b.rect.width) -
      Math.max(a.rect.x, b.rect.x);

  return horizontalBoundary && horizontalBoundary > 0
    ? horizontalBoundary
    : 0;
}

/**
 * Connect rooms using the Phase 05 geometry. Shared walls are the primary
 * connection; the two nearest rooms are added so every tour is navigable.
 */
export function getConnectedRoomIds(
  plan: DimensionedFloorPlan,
  roomId: string,
): string[] {
  const room = plan.rooms.find((item) => item.id === roomId);
  if (!room) return [];

  const sameLevel = plan.rooms.filter(
    (item) => item.level === room.level && item.id !== roomId,
  );
  const adjacent = sameLevel
    .filter((item) => getSharedBoundaryLength(room, item) > 0)
    .map((item) => item.id);

  const centre = getRoomCentre(room);
  const nearest = sameLevel
    .map((item) => {
      const other = getRoomCentre(item);
      return {
        id: item.id,
        distance: Math.hypot(other.x - centre.x, other.z - centre.z),
      };
    })
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 2)
    .map((item) => item.id);

  return Array.from(new Set([...adjacent, ...nearest]));
}

function getHotspotPosition(
  room: DimensionedRoom,
  target: DimensionedRoom,
): [number, number, number] {
  const centre = getRoomCentre(room);
  const targetCentre = getRoomCentre(target);
  const dx = targetCentre.x - centre.x;
  const dz = targetCentre.z - centre.z;
  const rawLength = Math.hypot(dx, dz);
  if (rawLength < 0.001) {
    return [
      centre.x,
      5.1,
      centre.z - Math.max(1.2, room.rect.depth / 2 - 1.1),
    ];
  }
  const length = rawLength;
  const directionX = dx / length;
  const directionZ = dz / length;

  const xDistance =
    directionX === 0
      ? Number.POSITIVE_INFINITY
      : room.rect.width / 2 / Math.abs(directionX);
  const zDistance =
    directionZ === 0
      ? Number.POSITIVE_INFINITY
      : room.rect.depth / 2 / Math.abs(directionZ);
  const wallDistance = Math.min(xDistance, zDistance);
  const markerDistance = Math.max(1.2, wallDistance - 1.1);

  return [
    centre.x + directionX * markerDistance,
    5.1,
    centre.z + directionZ * markerDistance,
  ];
}

export function getTourHotspots(
  plan: DimensionedFloorPlan,
  roomId: string,
): TourHotspot[] {
  const room = plan.rooms.find((item) => item.id === roomId);
  if (!room) return [];

  const targets = getConnectedRoomIds(plan, roomId)
    .map((id) => plan.rooms.find((item) => item.id === id))
    .filter((item): item is DimensionedRoom => item !== undefined);

  const hotspots = targets.map((target) => ({
    roomId: target.id,
    label: getTourRoomLabel(target),
    position: getHotspotPosition(room, target),
    level: target.level,
  }));

  if (plan.levels === 2 && room.level === 0) {
    const stair = plan.rooms.find(
      (item) => item.id === "stair" && item.level === room.level,
    );
    const upper = getTourRooms(plan).find((item) => item.level === 1);
    if (upper) {
      const position = stair
        ? getHotspotPosition(room, stair)
        : ([getRoomCentre(room).x + 3, 5.1, getRoomCentre(room).z] as [
            number,
            number,
            number,
          ]);
      hotspots.push({
        roomId: upper.id,
        label: "Go upstairs",
        position,
        level: 1,
      });
    }
  } else if (plan.levels === 2 && room.level === 1) {
    const lower = getTourRooms(plan).find((item) => item.level === 0);
    if (lower) {
      const position = getHotspotPosition(room, lower);
      hotspots.push({
        roomId: lower.id,
        label: "Go downstairs",
        position,
        level: 0,
      });
    }
  }

  return hotspots;
}

export function getAdjacentTourRooms(
  plan: DimensionedFloorPlan,
  roomId: string,
): { previous: DimensionedRoom; next: DimensionedRoom } {
  const rooms = getTourRooms(plan);
  const index = rooms.findIndex((room) => room.id === roomId);
  const safeIndex = index >= 0 ? index : 0;
  return {
    previous: rooms[(safeIndex - 1 + rooms.length) % rooms.length],
    next: rooms[(safeIndex + 1) % rooms.length],
  };
}

export function getCustomizationEstimate(
  plan: DimensionedFloorPlan,
  preferences: Pick<
    VirtualTourPreferences,
    "wallColor" | "flooring" | "furnitureStyle" | "lighting"
  >,
): CustomizationEstimate {
  const area = plan.carpetAreaSqft;
  const wall = WALL_COLORS[preferences.wallColor];
  const flooring = FLOORING_OPTIONS[preferences.flooring];
  const furniture = FURNITURE_STYLES[preferences.furnitureStyle];
  const lighting = LIGHTING_MODES[preferences.lighting];

  const lines = [
    {
      id: "wall" as const,
      label: "Wall finish",
      description: `${wall.label} · ${Math.round(area * 2.4).toLocaleString("en-IN")} sq. ft. wall allowance`,
      amountInr: Math.round(area * 2.4 * wall.rateSqft),
    },
    {
      id: "flooring" as const,
      label: "Flooring",
      description: `${flooring.label} · ${Math.round(area).toLocaleString("en-IN")} sq. ft.`,
      amountInr: Math.round(area * flooring.rateSqft),
    },
    {
      id: "furniture" as const,
      label: "Furniture package",
      description: `${furniture.label} · ${plan.configuration} package allowance`,
      amountInr: Math.round(area * furniture.rateSqft),
    },
    {
      id: "lighting" as const,
      label: "Lighting scene",
      description: `${lighting.label} · fixtures and scene allowance`,
      amountInr: Math.round(area * lighting.rateSqft),
    },
  ];

  return {
    areaSqft: area,
    lines,
    totalInr: lines.reduce((sum, line) => sum + line.amountInr, 0),
    isIllustrative: true,
  };
}

export function formatTourRoomName(
  plan: DimensionedFloorPlan,
  roomId: string,
): string {
  const room = plan.rooms.find((item) => item.id === roomId);
  return room ? getTourRoomLabel(room) : "Room";
}
