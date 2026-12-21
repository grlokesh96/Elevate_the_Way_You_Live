import { getRoomsForUnit, getUnitById } from "@/data";
import type { Listing, Room, RoomType, Unit } from "@/types";

const FALLBACK_ROOMS: Array<{
  suffix: string;
  name: string;
  type: RoomType;
  ratio: number;
}> = [
  { suffix: "living", name: "Living & Dining", type: "living", ratio: 0.28 },
  { suffix: "kitchen", name: "Kitchen", type: "kitchen", ratio: 0.11 },
  { suffix: "primary", name: "Primary Suite", type: "bedroom", ratio: 0.17 },
  { suffix: "bedroom-2", name: "Bedroom Two", type: "bedroom", ratio: 0.13 },
  { suffix: "bedroom-3", name: "Bedroom Three", type: "bedroom", ratio: 0.12 },
  { suffix: "balcony", name: "Sky Balcony", type: "balcony", ratio: 0.07 },
];

export function getListingWalkthrough(listing: Listing): {
  unit: Unit;
  rooms: Room[];
} {
  const linkedUnit = listing.unitId ? getUnitById(listing.unitId) : undefined;
  const linkedRooms = linkedUnit ? getRoomsForUnit(linkedUnit.id) : [];

  if (linkedUnit && linkedRooms.length > 0) {
    return { unit: linkedUnit, rooms: linkedRooms };
  }

  const unit: Unit = {
    id: `unit-${listing.id}-walkthrough`,
    projectId: listing.projectId ?? `project-${listing.id}`,
    towerId: null,
    floorId: null,
    listingId: listing.id,
    unitNumber: listing.title,
    areaSqft: listing.areaSqft,
    bedrooms: listing.bedrooms ?? 0,
    bathrooms: listing.bathrooms ?? 0,
    priceInr: listing.priceInr,
    status: listing.status === "available" ? "available" : "reserved",
    roomIds: [],
    isDemo: true,
  };

  const bedrooms = listing.bedrooms ?? 2;
  const rooms = FALLBACK_ROOMS.filter((room) => {
    if (room.suffix === "bedroom-3") return bedrooms >= 3;
    if (room.suffix === "bedroom-2") return bedrooms >= 2;
    return true;
  }).map((room) => ({
    id: `room-${listing.id}-${room.suffix}`,
    unitId: unit.id,
    name: room.name,
    type: room.type,
    areaSqft: Math.max(60, Math.round(listing.areaSqft * room.ratio)),
    dimensions: undefined,
    isDemo: true,
  }));

  unit.roomIds = rooms.map((room) => room.id);
  return { unit, rooms };
}
