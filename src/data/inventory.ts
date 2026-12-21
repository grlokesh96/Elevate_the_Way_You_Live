import type {
  FacingDirection,
  InventoryTower,
  InventoryUnit,
  ListingImage,
  Room,
  RoomType,
  TowerCode,
  UnitStatus,
} from "@/types";

export const INVENTORY_PROJECT_ID = "project-elevora-sky-gardens";
export const INVENTORY_PROJECT_SLUG = "elevora-sky-gardens";
export const INVENTORY_FLOOR_COUNT = 20;
export const INVENTORY_UNITS_PER_FLOOR = 4;
export const INVENTORY_TOWER_CODES: TowerCode[] = ["A", "B", "C"];

export const INVENTORY_TOWERS: InventoryTower[] = [
  {
    id: "tower-sky-gardens-a",
    projectId: INVENTORY_PROJECT_ID,
    code: "A",
    name: "Tower A · Aurelia",
    totalFloors: INVENTORY_FLOOR_COUNT,
    unitsPerFloor: INVENTORY_UNITS_PER_FLOOR,
    position: [-7.2, -1.5],
    isDemo: true,
  },
  {
    id: "tower-sky-gardens-b",
    projectId: INVENTORY_PROJECT_ID,
    code: "B",
    name: "Tower B · Borealis",
    totalFloors: INVENTORY_FLOOR_COUNT,
    unitsPerFloor: INVENTORY_UNITS_PER_FLOOR,
    position: [0, -3.8],
    isDemo: true,
  },
  {
    id: "tower-sky-gardens-c",
    projectId: INVENTORY_PROJECT_ID,
    code: "C",
    name: "Tower C · Celeste",
    totalFloors: INVENTORY_FLOOR_COUNT,
    unitsPerFloor: INVENTORY_UNITS_PER_FLOOR,
    position: [7.2, -1.5],
    isDemo: true,
  },
];

interface UnitBlueprint {
  sequence: number;
  configuration: string;
  bedrooms: number;
  bathrooms: number;
  carpetAreaSqft: number;
  builtUpAreaSqft: number;
  facing: FacingDirection;
  basePriceInr: number;
  interiorImage: ListingImage;
}

const UNIT_BLUEPRINTS: UnitBlueprint[] = [
  {
    sequence: 1,
    configuration: "2 BHK Classic",
    bedrooms: 2,
    bathrooms: 2,
    carpetAreaSqft: 980,
    builtUpAreaSqft: 1_240,
    facing: "East",
    basePriceInr: 14_500_000,
    interiorImage: {
      src: "/images/residence-aurum.jpg",
      alt: "Fictional interior mood for a two-bedroom residence",
    },
  },
  {
    sequence: 2,
    configuration: "3 BHK Signature",
    bedrooms: 3,
    bathrooms: 3,
    carpetAreaSqft: 1_320,
    builtUpAreaSqft: 1_680,
    facing: "West",
    basePriceInr: 20_500_000,
    interiorImage: {
      src: "/images/residence-courtyard.jpg",
      alt: "Fictional interior mood for a three-bedroom residence",
    },
  },
  {
    sequence: 3,
    configuration: "3 BHK Premium",
    bedrooms: 3,
    bathrooms: 3,
    carpetAreaSqft: 1_540,
    builtUpAreaSqft: 1_960,
    facing: "North-East",
    basePriceInr: 24_500_000,
    interiorImage: {
      src: "/images/residence-ivory.jpg",
      alt: "Fictional interior mood for a premium corner residence",
    },
  },
  {
    sequence: 4,
    configuration: "4 BHK Sky Residence",
    bedrooms: 4,
    bathrooms: 5,
    carpetAreaSqft: 1_980,
    builtUpAreaSqft: 2_520,
    facing: "South-West",
    basePriceInr: 33_500_000,
    interiorImage: {
      src: "/images/residences/skyline-financial-district.jpg",
      alt: "Fictional interior mood for a sky residence",
    },
  },
];

const TOWER_PRICE_MULTIPLIERS: Record<TowerCode, number> = {
  A: 1,
  B: 1.04,
  C: 1.09,
};

export const AVAILABILITY_LABELS: Record<UnitStatus, string> = {
  available: "Available",
  sold: "Sold",
  reserved: "Reserved",
  unavailable: "Unavailable",
};

export const AVAILABILITY_COLORS: Record<UnitStatus, string> = {
  available: "#5f9f72",
  sold: "#b05252",
  reserved: "#d39a45",
  unavailable: "#777777",
};

export const AVAILABILITY_DESCRIPTIONS: Record<UnitStatus, string> = {
  available: "Open for a demonstration site-visit request.",
  sold: "This fictional residence has been marked sold.",
  reserved: "This fictional residence is currently reserved.",
  unavailable: "This fictional residence is not being offered.",
};

/** FNV-1a based deterministic hash, stable across server and browser. */
export function hashInventoryId(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function getDeterministicAvailability(unitId: string): UnitStatus {
  if (unitId === "A-12-03") return "available";
  const bucket = hashInventoryId(unitId) % 100;
  if (bucket < 59) return "available";
  if (bucket < 74) return "sold";
  if (bucket < 87) return "reserved";
  return "unavailable";
}

function roundToFiftyThousand(value: number): number {
  return Math.round(value / 50_000) * 50_000;
}

export function getInventoryPrice(
  towerCode: TowerCode,
  floor: number,
  sequence: number,
): number {
  const blueprint = UNIT_BLUEPRINTS[sequence - 1];
  return roundToFiftyThousand(
    blueprint.basePriceInr *
      TOWER_PRICE_MULTIPLIERS[towerCode] *
      (1 + (floor - 1) * 0.008),
  );
}

export function getTowerByCode(code: TowerCode): InventoryTower {
  return INVENTORY_TOWERS.find((tower) => tower.code === code)!;
}

export function getInventoryTowerId(code: TowerCode): string {
  return `tower-sky-gardens-${code.toLowerCase()}`;
}

export function getInventoryFloorId(code: TowerCode, floor: number): string {
  return `floor-sky-gardens-${code.toLowerCase()}-${String(floor).padStart(2, "0")}`;
}

export function createInventoryUnitId(
  towerCode: TowerCode,
  floor: number,
  sequence: number,
): string {
  return `${towerCode}-${String(floor).padStart(2, "0")}-${String(sequence).padStart(2, "0")}`;
}

interface RoomBlueprint {
  suffix: string;
  name: string;
  type: RoomType;
  areaSqft: number;
  dimensions?: string;
}

function getRoomBlueprints(unit: InventoryUnit): RoomBlueprint[] {
  const rooms: RoomBlueprint[] = [
    {
      suffix: "living",
      name: "Living & Dining",
      type: "living",
      areaSqft: Math.round(unit.carpetAreaSqft * 0.28),
      dimensions: unit.bedrooms >= 3 ? "20 ft × 18 ft" : "17 ft × 15 ft",
    },
    {
      suffix: "kitchen",
      name: "Kitchen",
      type: "kitchen",
      areaSqft: Math.round(unit.carpetAreaSqft * 0.11),
    },
    {
      suffix: "primary",
      name: "Primary Bedroom",
      type: "bedroom",
      areaSqft: Math.round(unit.carpetAreaSqft * 0.17),
      dimensions: "14 ft × 13 ft",
    },
    {
      suffix: "bedroom-2",
      name: "Bedroom Two",
      type: "bedroom",
      areaSqft: Math.round(unit.carpetAreaSqft * 0.13),
      dimensions: "12 ft × 12 ft",
    },
  ];

  if (unit.bedrooms >= 3) {
    rooms.push({
      suffix: "bedroom-3",
      name: "Bedroom Three",
      type: "bedroom",
      areaSqft: Math.round(unit.carpetAreaSqft * 0.12),
      dimensions: "11 ft 6 in × 12 ft",
    });
  }

  if (unit.bedrooms >= 4) {
    rooms.push({
      suffix: "bedroom-4",
      name: "Bedroom Four",
      type: "bedroom",
      areaSqft: Math.round(unit.carpetAreaSqft * 0.12),
      dimensions: "12 ft × 12 ft",
    });
  }

  rooms.push({
    suffix: "balcony",
    name: "Sky Balcony",
    type: "balcony",
    areaSqft: Math.round(unit.carpetAreaSqft * 0.07),
    dimensions: "10 ft × 6 ft",
  });

  return rooms;
}

function buildInventory(): InventoryUnit[] {
  const units: InventoryUnit[] = [];

  for (const tower of INVENTORY_TOWERS) {
    for (let floor = 1; floor <= INVENTORY_FLOOR_COUNT; floor += 1) {
      for (const blueprint of UNIT_BLUEPRINTS) {
        const id = createInventoryUnitId(tower.code, floor, blueprint.sequence);
        const unit: InventoryUnit = {
          id,
          projectId: INVENTORY_PROJECT_ID,
          towerId: getInventoryTowerId(tower.code),
          floorId: getInventoryFloorId(tower.code, floor),
          listingId: null,
          unitNumber: id,
          areaSqft: blueprint.builtUpAreaSqft,
          bedrooms: blueprint.bedrooms,
          bathrooms: blueprint.bathrooms,
          priceInr: getInventoryPrice(tower.code, floor, blueprint.sequence),
          status: getDeterministicAvailability(id),
          roomIds: [],
          isDemo: true,
          towerCode: tower.code,
          floorNumber: floor,
          sequence: blueprint.sequence,
          configuration: blueprint.configuration,
          carpetAreaSqft: blueprint.carpetAreaSqft,
          builtUpAreaSqft: blueprint.builtUpAreaSqft,
          facing: blueprint.facing,
          interiorImage: blueprint.interiorImage,
        };
        unit.roomIds = getRoomBlueprints(unit).map(
          (room) => `room-${id.toLowerCase()}-${room.suffix}`,
        );
        units.push(unit);
      }
    }
  }

  return units;
}

export const demoInventoryUnits: InventoryUnit[] = buildInventory();

export function getInventoryUnitById(id: string): InventoryUnit | undefined {
  return demoInventoryUnits.find((unit) => unit.id === id);
}

export function getInventoryUnitsForTower(code: TowerCode): InventoryUnit[] {
  return demoInventoryUnits.filter((unit) => unit.towerCode === code);
}

export function getInventoryUnitsForFloor(
  code: TowerCode,
  floor: number,
): InventoryUnit[] {
  return demoInventoryUnits.filter(
    (unit) => unit.towerCode === code && unit.floorNumber === floor,
  );
}

export function getInventoryRooms(unitId: string): Room[] {
  const unit = getInventoryUnitById(unitId);
  if (!unit) return [];

  return getRoomBlueprints(unit).map((room) => ({
    id: `room-${unit.id.toLowerCase()}-${room.suffix}`,
    unitId: unit.id,
    name: room.name,
    type: room.type,
    areaSqft: room.areaSqft,
    dimensions: room.dimensions,
    isDemo: true,
  }));
}

export function getInventoryAvailabilityCounts(units: InventoryUnit[]) {
  return units.reduce(
    (counts, unit) => {
      counts[unit.status] += 1;
      return counts;
    },
    { available: 0, sold: 0, reserved: 0, unavailable: 0 } as Record<
      UnitStatus,
      number
    >,
  );
}

export function getInventoryPriceRange(units: InventoryUnit[]) {
  const prices = units.map((unit) => unit.priceInr);
  return {
    min: Math.min(...prices),
    max: Math.max(...prices),
  };
}

export function canScheduleVisit(unit: InventoryUnit): boolean {
  return unit.status === "available";
}

export function getUnitBlueprint(sequence: number): UnitBlueprint {
  return UNIT_BLUEPRINTS[sequence - 1];
}
