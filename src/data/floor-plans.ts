import type {
  DimensionedFloorPlan,
  DimensionedRoom,
  FloorPlanDoor,
  FloorPlanLayoutId,
  FloorPlanWindow,
} from "@/types/floor-plan";
import type { RoomType } from "@/types";

function room(
  id: string,
  name: string,
  type: RoomType,
  x: number,
  z: number,
  width: number,
  depth: number,
  level: 0 | 1 = 0,
  enclosed = true,
): DimensionedRoom {
  return {
    id,
    name,
    type,
    rect: { x, z, width, depth },
    level,
    enclosed,
  };
}

function door(
  id: string,
  roomId: string,
  x: number,
  z: number,
  width: number,
  orientation: "horizontal" | "vertical",
): FloorPlanDoor {
  return { id, roomId, x, z, width, orientation };
}

function window(
  id: string,
  roomId: string,
  x: number,
  z: number,
  width: number,
  orientation: "horizontal" | "vertical",
): FloorPlanWindow {
  return { id, roomId, x, z, width, orientation };
}

function buildPlan(
  plan: Omit<
    DimensionedFloorPlan,
    "carpetAreaSqft" | "builtUpAreaSqft"
  >,
): DimensionedFloorPlan {
  const carpetAreaSqft =
    Math.round(
      plan.rooms.reduce(
        (sum, item) => sum + item.rect.width * item.rect.depth,
        0,
      ) * 100,
    ) / 100;
  return {
    ...plan,
    carpetAreaSqft,
    builtUpAreaSqft: Math.round(carpetAreaSqft * 1.12),
  };
}

export const floorPlanLayouts: DimensionedFloorPlan[] = [
  buildPlan({
    id: "1bhk-compact",
    name: "The Compact 1 BHK",
    configuration: "1 BHK",
    description:
      "A light, efficient one-bedroom residence with a dedicated study corner, balcony and practical utility.",
    bedrooms: 1,
    bathrooms: 1,
    width: 30,
    depth: 32,
    levels: 1,
    rooms: [
      room("living", "Living & Dining", "living", 0, 0, 18, 16, 0, false),
      room("kitchen", "Kitchen", "kitchen", 18, 0, 12, 10),
      room("utility", "Utility", "utility", 18, 10, 12, 6),
      room("bedroom", "Bedroom", "bedroom", 0, 16, 15, 16),
      room("bathroom", "Bathroom", "bathroom", 15, 16, 7, 8),
      room("study", "Study Nook", "study", 15, 24, 7, 8),
      room("balcony", "Sky Balcony", "balcony", 22, 16, 8, 8, 0, false),
      room("foyer", "Entrance Foyer", "living", 22, 24, 8, 8, 0, false),
    ],
    doors: [
      door("entry", "foyer", 26, 32, 3.5, "horizontal"),
      door("bedroom-door", "bedroom", 15, 23, 3, "vertical"),
      door("bathroom-door", "bathroom", 18.5, 24, 2.75, "horizontal"),
    ],
    windows: [
      window("living-window", "living", 9, 0, 8, "horizontal"),
      window("bedroom-window", "bedroom", 7.5, 32, 6, "horizontal"),
      window("kitchen-window", "kitchen", 24, 0, 5, "horizontal"),
      window("balcony-window", "balcony", 26, 16, 4, "horizontal"),
    ],
  }),
  buildPlan({
    id: "2bhk-classic",
    name: "The Classic 2 BHK",
    configuration: "2 BHK",
    description:
      "A balanced two-bedroom layout with a generous living space, two bathrooms and an evening balcony.",
    bedrooms: 2,
    bathrooms: 2,
    width: 34,
    depth: 32,
    levels: 1,
    rooms: [
      room("living", "Living & Dining", "living", 0, 0, 20, 11, 0, false),
      room("foyer", "Entrance Foyer", "living", 0, 11, 20, 4, 0, false),
      room("kitchen", "Kitchen", "kitchen", 20, 0, 14, 10),
      room("utility", "Utility", "utility", 20, 10, 14, 5),
      room("bedroom-1", "Primary Bedroom", "bedroom", 0, 15, 15, 17),
      room("bedroom-2", "Bedroom Two", "bedroom", 15, 15, 12, 12),
      room("balcony", "Evening Balcony", "balcony", 15, 27, 12, 5, 0, false),
      room("bathroom-1", "Bathroom One", "bathroom", 27, 15, 7, 8),
      room("bathroom-2", "Bathroom Two", "bathroom", 27, 23, 7, 9),
    ],
    doors: [
      door("entry", "foyer", 18, 15, 3.5, "horizontal"),
      door("bedroom-1-door", "bedroom-1", 15, 23, 3, "vertical"),
      door("bedroom-2-door", "bedroom-2", 21, 27, 3, "horizontal"),
      door("bathroom-1-door", "bathroom-1", 30.5, 23, 2.75, "horizontal"),
      door("bathroom-2-door", "bathroom-2", 30.5, 32, 2.75, "horizontal"),
    ],
    windows: [
      window("living-window", "living", 10, 0, 9, "horizontal"),
      window("bedroom-1-window", "bedroom-1", 7.5, 32, 7, "horizontal"),
      window("bedroom-2-window", "bedroom-2", 21, 27, 5, "horizontal"),
      window("kitchen-window", "kitchen", 27, 0, 6, "horizontal"),
      window("balcony-window", "balcony", 21, 32, 5, "horizontal"),
    ],
  }),
  buildPlan({
    id: "3bhk-signature",
    name: "The Signature 3 BHK",
    configuration: "3 BHK",
    description:
      "A three-bedroom corner composition with a large living room, private balconies and three full bathrooms.",
    bedrooms: 3,
    bathrooms: 3,
    width: 38,
    depth: 34,
    levels: 1,
    rooms: [
      room("living", "Living & Dining", "living", 0, 0, 22, 12, 0, false),
      room("foyer", "Entrance Foyer", "living", 0, 12, 22, 4, 0, false),
      room("kitchen", "Kitchen", "kitchen", 22, 0, 16, 10),
      room("utility", "Utility", "utility", 22, 10, 16, 6),
      room("bedroom-1", "Primary Bedroom", "bedroom", 0, 16, 13, 18),
      room("bedroom-2", "Bedroom Two", "bedroom", 13, 16, 12, 11),
      room("bedroom-3", "Bedroom Three", "bedroom", 25, 16, 13, 11),
      room("balcony", "Private Balcony", "balcony", 13, 27, 12, 7, 0, false),
      room("bathroom-1", "Bathroom One", "bathroom", 25, 27, 4, 7),
      room("bathroom-2", "Bathroom Two", "bathroom", 29, 27, 5, 7),
      room("bathroom-3", "Family Bathroom", "bathroom", 34, 27, 4, 7),
    ],
    doors: [
      door("entry", "foyer", 20, 16, 3.5, "horizontal"),
      door("bedroom-1-door", "bedroom-1", 13, 24, 3, "vertical"),
      door("bedroom-2-door", "bedroom-2", 19, 27, 3, "horizontal"),
      door("bedroom-3-door", "bedroom-3", 31.5, 27, 3, "horizontal"),
      door("bathroom-1-door", "bathroom-1", 27, 34, 2.25, "horizontal"),
      door("bathroom-2-door", "bathroom-2", 31.5, 34, 2.5, "horizontal"),
      door("bathroom-3-door", "bathroom-3", 36, 34, 2.25, "horizontal"),
    ],
    windows: [
      window("living-window", "living", 11, 0, 10, "horizontal"),
      window("bedroom-1-window", "bedroom-1", 6.5, 34, 6, "horizontal"),
      window("bedroom-2-window", "bedroom-2", 19, 27, 5, "horizontal"),
      window("bedroom-3-window", "bedroom-3", 31.5, 27, 6, "horizontal"),
      window("kitchen-window", "kitchen", 30, 0, 7, "horizontal"),
      window("balcony-window", "balcony", 19, 34, 6, "horizontal"),
    ],
  }),
  buildPlan({
    id: "4bhk-grand",
    name: "The Grand 4 BHK",
    configuration: "4 BHK",
    description:
      "A spacious four-bedroom residence with a study, four bathrooms, generous entertaining spaces and two balconies.",
    bedrooms: 4,
    bathrooms: 3,
    width: 42,
    depth: 36,
    levels: 1,
    rooms: [
      room("living", "Living & Dining", "living", 0, 0, 24, 12, 0, false),
      room("foyer", "Entrance Foyer", "living", 0, 12, 24, 4, 0, false),
      room("kitchen", "Kitchen", "kitchen", 24, 0, 18, 10),
      room("utility", "Utility", "utility", 24, 10, 18, 6),
      room("bedroom-1", "Primary Bedroom", "bedroom", 0, 16, 14, 20),
      room("bedroom-2", "Bedroom Two", "bedroom", 14, 16, 12, 12),
      room("bedroom-3", "Bedroom Three", "bedroom", 26, 16, 10, 12),
      room("bedroom-4", "Bedroom Four", "bedroom", 26, 28, 10, 8),
      room("balcony", "Grand Balcony", "balcony", 14, 28, 12, 8, 0, false),
      room("bathroom-1", "Bathroom One", "bathroom", 36, 16, 6, 7),
      room("bathroom-2", "Bathroom Two", "bathroom", 36, 23, 6, 7),
      room("study", "Study", "study", 36, 30, 6, 6),
    ],
    doors: [
      door("entry", "foyer", 22, 16, 4, "horizontal"),
      door("bedroom-1-door", "bedroom-1", 14, 25, 3, "vertical"),
      door("bedroom-2-door", "bedroom-2", 20, 28, 3, "horizontal"),
      door("bedroom-3-door", "bedroom-3", 31, 28, 3, "horizontal"),
      door("bedroom-4-door", "bedroom-4", 36, 32, 2.75, "vertical"),
      door("bathroom-1-door", "bathroom-1", 39, 23, 2.5, "horizontal"),
      door("bathroom-2-door", "bathroom-2", 39, 30, 2.5, "horizontal"),
    ],
    windows: [
      window("living-window", "living", 12, 0, 12, "horizontal"),
      window("bedroom-1-window", "bedroom-1", 7, 36, 7, "horizontal"),
      window("bedroom-2-window", "bedroom-2", 20, 28, 6, "horizontal"),
      window("bedroom-3-window", "bedroom-3", 31, 28, 5, "horizontal"),
      window("bedroom-4-window", "bedroom-4", 36, 32, 5, "vertical"),
      window("kitchen-window", "kitchen", 33, 0, 8, "horizontal"),
      window("balcony-window", "balcony", 20, 36, 6, "horizontal"),
    ],
  }),
  buildPlan({
    id: "duplex-atelier",
    name: "The Atelier Duplex",
    configuration: "Duplex",
    description:
      "A two-level home with guest accommodation below and a private bedroom wing above, connected by an internal stair.",
    bedrooms: 4,
    bathrooms: 3,
    width: 34,
    depth: 32,
    levels: 2,
    rooms: [
      room("living", "Living & Dining", "living", 0, 0, 20, 16, 0, false),
      room("dining", "Dining Salon", "dining", 20, 0, 14, 10, 0, false),
      room("kitchen", "Kitchen", "kitchen", 20, 10, 14, 6),
      room("bedroom-1", "Guest Bedroom", "bedroom", 0, 16, 14, 16),
      room("bathroom-1", "Guest Bathroom", "bathroom", 14, 16, 7, 8),
      room("foyer", "Entrance Foyer", "living", 14, 24, 7, 8, 0, false),
      room("stair", "Internal Stair", "utility", 21, 16, 7, 16, 0, false),
      room("courtyard", "Light Court", "terrace", 28, 16, 6, 8, 0, false),
      room("utility", "Utility", "utility", 28, 24, 6, 8),
      room("bedroom-2", "Primary Bedroom", "bedroom", 0, 0, 16, 16, 1),
      room("bedroom-3", "Bedroom Three", "bedroom", 16, 0, 11, 16, 1),
      room("bedroom-4", "Bedroom Four", "bedroom", 14, 16, 12, 16, 1),
      room("lounge", "Family Lounge", "lounge", 0, 16, 14, 16, 1, false),
      room("bathroom-2", "Bathroom Two", "bathroom", 27, 0, 7, 8, 1),
      room("bathroom-3", "Bathroom Three", "bathroom", 27, 8, 7, 8, 1),
      room("terrace", "Upper Terrace", "terrace", 26, 16, 8, 16, 1, false),
    ],
    doors: [
      door("entry", "foyer", 17.5, 32, 3.5, "horizontal"),
      door("bedroom-1-door", "bedroom-1", 14, 24, 3, "vertical"),
      door("bathroom-1-door", "bathroom-1", 17.5, 24, 2.75, "horizontal"),
      door("bedroom-2-door", "bedroom-2", 16, 10, 3, "vertical"),
      door("bedroom-3-door", "bedroom-3", 21.5, 12, 3, "horizontal"),
      door("bedroom-4-door", "bedroom-4", 20, 32, 3, "horizontal"),
      door("bathroom-2-door", "bathroom-2", 30.5, 8, 2.75, "horizontal"),
      door("bathroom-3-door", "bathroom-3", 30.5, 16, 2.75, "horizontal"),
    ],
    windows: [
      window("living-window", "living", 10, 0, 10, "horizontal"),
      window("guest-window", "bedroom-1", 7, 32, 6, "horizontal"),
      window("bedroom-2-window", "bedroom-2", 8, 0, 7, "horizontal"),
      window("bedroom-3-window", "bedroom-3", 21.5, 0, 5, "horizontal"),
      window("bedroom-4-window", "bedroom-4", 20, 32, 6, "horizontal"),
      window("lounge-window", "lounge", 7, 16, 6, "horizontal"),
      window("terrace-window", "terrace", 30, 16, 4, "horizontal"),
    ],
  }),
  buildPlan({
    id: "penthouse-sky",
    name: "The Sky Penthouse",
    configuration: "Penthouse",
    description:
      "A two-level sky residence with an internal stair, private pool terrace, sky lounge and four bedrooms.",
    bedrooms: 4,
    bathrooms: 4,
    width: 44,
    depth: 38,
    levels: 2,
    rooms: [
      room("living", "Grand Living", "living", 0, 0, 26, 14, 0, false),
      room("foyer", "Entrance Foyer", "living", 0, 14, 26, 4, 0, false),
      room("dining", "Dining Salon", "dining", 26, 0, 18, 11, 0, false),
      room("kitchen", "Chef's Kitchen", "kitchen", 26, 11, 18, 7),
      room("bedroom-1", "Primary Bedroom", "bedroom", 0, 18, 16, 20),
      room("bedroom-2", "Bedroom Two", "bedroom", 16, 18, 12, 12),
      room("study", "Private Study", "study", 16, 30, 12, 8),
      room("bathroom-1", "Bathroom One", "bathroom", 28, 18, 7, 8),
      room("bathroom-2", "Bathroom Two", "bathroom", 28, 26, 7, 8),
      room("bathroom-3", "Powder Room", "bathroom", 28, 34, 7, 4),
      room("stair", "Internal Stair", "utility", 35, 18, 9, 20, 0, false),
      room("bedroom-3", "Bedroom Three", "bedroom", 0, 0, 14, 14, 1),
      room("bedroom-4", "Bedroom Four", "bedroom", 14, 0, 12, 20, 1),
      room("lounge", "Sky Lounge", "lounge", 26, 0, 18, 20, 1, false),
      room("bathroom-4", "Bathroom Four", "bathroom", 0, 14, 14, 6, 1),
      room("terrace", "Sky Terrace", "terrace", 0, 20, 26, 18, 1, false),
      room("pool-terrace", "Pool Terrace", "terrace", 26, 20, 18, 18, 1, false),
    ],
    doors: [
      door("entry", "foyer", 24, 18, 4, "horizontal"),
      door("bedroom-1-door", "bedroom-1", 16, 28, 3, "vertical"),
      door("bedroom-2-door", "bedroom-2", 22, 30, 3, "horizontal"),
      door("study-door", "study", 22, 38, 3, "horizontal"),
      door("bathroom-1-door", "bathroom-1", 31.5, 26, 2.75, "horizontal"),
      door("bathroom-2-door", "bathroom-2", 31.5, 34, 2.75, "horizontal"),
      door("bedroom-3-door", "bedroom-3", 14, 8, 3, "vertical"),
      door("bedroom-4-door", "bedroom-4", 20, 14, 3, "horizontal"),
      door("bathroom-4-door", "bathroom-4", 7, 20, 3, "horizontal"),
      door("terrace-door", "terrace", 13, 38, 5, "horizontal"),
      door("pool-door", "pool-terrace", 35, 38, 5, "horizontal"),
    ],
    windows: [
      window("living-window", "living", 13, 0, 14, "horizontal"),
      window("bedroom-1-window", "bedroom-1", 8, 38, 8, "horizontal"),
      window("bedroom-2-window", "bedroom-2", 22, 30, 6, "horizontal"),
      window("kitchen-window", "kitchen", 35, 11, 8, "horizontal"),
      window("bedroom-3-window", "bedroom-3", 7, 0, 7, "horizontal"),
      window("bedroom-4-window", "bedroom-4", 20, 0, 6, "horizontal"),
      window("lounge-window", "lounge", 35, 0, 9, "horizontal"),
      window("terrace-window", "terrace", 13, 38, 10, "horizontal"),
      window("pool-window", "pool-terrace", 35, 38, 8, "horizontal"),
    ],
  }),
];

export function getFloorPlanById(
  id: string,
): DimensionedFloorPlan | undefined {
  return floorPlanLayouts.find((plan) => plan.id === id);
}

export function getFloorPlanOrDefault(
  id: string | null | undefined,
): DimensionedFloorPlan {
  return getFloorPlanById(id ?? "") ?? floorPlanLayouts[2];
}

/** Maps a listing's bedroom/category to the correct plan. */
export function resolveFloorPlanIdForListing(
  bedrooms: number | null,
  category: string,
): FloorPlanLayoutId {
  if (category === "penthouse") return "penthouse-sky";
  if (category === "premium-villa" || category === "gated-community") {
    return (bedrooms ?? 4) >= 4 ? "4bhk-grand" : "duplex-atelier";
  }
  if (category === "residential-plot" || category === "commercial-property") {
    return "2bhk-classic";
  }
  if ((bedrooms ?? 3) <= 1) return "1bhk-compact";
  if (bedrooms === 2) return "2bhk-classic";
  if (bedrooms === 4) return "4bhk-grand";
  return "3bhk-signature";
}

/** Maps an inventory unit's sequence to a plan and keeps the unit ID link. */
export function resolveFloorPlanIdForInventoryUnit(
  sequence: number,
  configuration: string,
): FloorPlanLayoutId {
  if (configuration.toLowerCase().includes("sky residence")) {
    return "penthouse-sky";
  }
  if (sequence === 1) return "2bhk-classic";
  if (sequence === 2) return "3bhk-signature";
  if (sequence === 3) return "3bhk-signature";
  return "4bhk-grand";
}

export { floorPlanLayouts as demoFloorPlanLayouts };