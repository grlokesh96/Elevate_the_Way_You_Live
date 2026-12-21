import type {
  Floor,
  Listing,
  Project,
  Room,
  Tower,
  Unit,
} from "@/types";

/**
 * Fictional demonstration data for Elevora Phase 01.
 *
 * Every record is intentionally marked `isDemo: true`. Prices are in INR and
 * areas are in square feet. The IDs below are the canonical stable IDs and
 * must be reused verbatim by any future Supabase seed.
 */

export const demoListings: Listing[] = [
  {
    id: "listing-aurum-sky-1204",
    slug: "aurum-sky-1204-gachibowli",
    title: "The Aurum Sky Residences · 1204",
    category: "luxury-apartment",
    status: "available",
    priceInr: 28_500_000,
    areaSqft: 2_140,
    bedrooms: 3,
    bathrooms: 3,
    location: {
      locality: "Gachibowli",
      city: "Hyderabad",
      state: "Telangana",
      country: "India",
      postalCode: "500032",
    },
    summary:
      "A corner three-bedroom residence with a wraparound terrace, framed views and quiet, gallery-like interiors.",
    description:
      "Residence 1204 is a fictional corner home in The Aurum Sky Residences. Its open living spaces face the evening light, while a private study nook and deep balconies make room for unhurried city living. The material palette pairs warm ivory stone with dark timber and brushed champagne metal.",
    image: {
      src: "/images/residence-aurum.jpg",
      alt: "Fictional luxury high-rise residence with illuminated balconies and a reflecting pool",
    },
    features: [
      "Corner residence",
      "Private study nook",
      "Two covered car parks",
      "Clubhouse and lap pool access",
    ],
    projectId: "project-aurum-sky",
    unitId: "unit-aurum-sky-a-1204",
    isDemo: true,
  },
  {
    id: "listing-courtyard-villa-07",
    slug: "courtyard-villa-07-gandipet",
    title: "The Courtyard Villas · Villa 07",
    category: "premium-villa",
    status: "available",
    priceInr: 64_000_000,
    areaSqft: 4_800,
    bedrooms: 4,
    bathrooms: 5,
    location: {
      locality: "Gandipet",
      city: "Hyderabad",
      state: "Telangana",
      country: "India",
      postalCode: "500075",
    },
    summary:
      "A private four-bedroom villa organised around a shaded courtyard, with indoor and outdoor rooms in constant conversation.",
    description:
      "Villa 07 is a fictional courtyard home imagined for slow mornings and generous gatherings. A double-height living pavilion opens to water and sky, while deep verandahs keep the Hyderabad summer at a comfortable distance. Every principal room has a framed garden view.",
    image: {
      src: "/images/residence-courtyard.jpg",
      alt: "Fictional modern courtyard villa with a reflecting pool and warm ivory walls",
    },
    features: [
      "Private courtyard and reflecting pool",
      "Double-height living pavilion",
      "Staff suite",
      "Landscaped gated enclave",
    ],
    projectId: "project-courtyard-villas",
    unitId: "unit-courtyard-villas-07",
    isDemo: true,
  },
  {
    id: "listing-ivory-crest-ph01",
    slug: "ivory-crest-ph01-jubilee-hills",
    title: "Ivory Crest · Penthouse 01",
    category: "penthouse",
    status: "under-offer",
    priceInr: 97_500_000,
    areaSqft: 6_200,
    bedrooms: 5,
    bathrooms: 6,
    location: {
      locality: "Jubilee Hills",
      city: "Hyderabad",
      state: "Telangana",
      country: "India",
      postalCode: "500033",
    },
    summary:
      "A fictional sky residence with a 1,200 sq. ft. terrace, a private plunge pool and uninterrupted city views.",
    description:
      "Penthouse 01 crowns the fictional Ivory Crest address with a sequence of calm, light-filled rooms. The principal suite opens to its own terrace, while the main living space flows towards an outdoor lounge and plunge pool. A private lift lobby sets the tone on arrival.",
    image: {
      src: "/images/residence-ivory.jpg",
      alt: "Fictional penthouse living room opening to a private terrace pool at twilight",
    },
    features: [
      "Private lift lobby",
      "1,200 sq. ft. terrace",
      "Plunge pool",
      "Five ensuite bedrooms",
    ],
    projectId: "project-ivory-crest",
    unitId: "unit-ivory-crest-a-ph01",
    isDemo: true,
  },
];

export const demoProjects: Project[] = [
  {
    id: "project-aurum-sky",
    slug: "the-aurum-sky-residences",
    name: "The Aurum Sky Residences",
    category: "luxury-apartment",
    status: "under-construction",
    location: {
      locality: "Gachibowli",
      city: "Hyderabad",
      state: "Telangana",
      country: "India",
      postalCode: "500032",
    },
    summary:
      "A fictional collection of sky residences shaped around light, privacy and the Hyderabad horizon.",
    towerIds: ["tower-aurum-sky-a"],
    listingIds: ["listing-aurum-sky-1204"],
    isDemo: true,
  },
  {
    id: "project-courtyard-villas",
    slug: "the-courtyard-villas",
    name: "The Courtyard Villas",
    category: "premium-villa",
    status: "ready-to-move",
    location: {
      locality: "Gandipet",
      city: "Hyderabad",
      state: "Telangana",
      country: "India",
      postalCode: "500075",
    },
    summary:
      "A fictional gated enclave of seven courtyard villas, each designed around water, shade and sky.",
    towerIds: [],
    listingIds: ["listing-courtyard-villa-07"],
    isDemo: true,
  },
  {
    id: "project-ivory-crest",
    slug: "ivory-crest",
    name: "Ivory Crest",
    category: "penthouse",
    status: "ready-to-move",
    location: {
      locality: "Jubilee Hills",
      city: "Hyderabad",
      state: "Telangana",
      country: "India",
      postalCode: "500033",
    },
    summary:
      "A fictional boutique address of twelve residences and one penthouse above Jubilee Hills.",
    towerIds: ["tower-ivory-crest-a"],
    listingIds: ["listing-ivory-crest-ph01"],
    isDemo: true,
  },
];

export const demoTowers: Tower[] = [
  {
    id: "tower-aurum-sky-a",
    projectId: "project-aurum-sky",
    name: "Tower A · Horizon",
    totalFloors: 18,
    floorIds: ["floor-aurum-sky-a-11", "floor-aurum-sky-a-12"],
    isDemo: true,
  },
  {
    id: "tower-ivory-crest-a",
    projectId: "project-ivory-crest",
    name: "The Ivory Tower",
    totalFloors: 12,
    floorIds: ["floor-ivory-crest-a-ph"],
    isDemo: true,
  },
];

export const demoFloors: Floor[] = [
  {
    id: "floor-aurum-sky-a-11",
    towerId: "tower-aurum-sky-a",
    level: 11,
    label: "Level 11",
    unitIds: ["unit-aurum-sky-a-1103"],
    isDemo: true,
  },
  {
    id: "floor-aurum-sky-a-12",
    towerId: "tower-aurum-sky-a",
    level: 12,
    label: "Level 12",
    unitIds: ["unit-aurum-sky-a-1204"],
    isDemo: true,
  },
  {
    id: "floor-ivory-crest-a-ph",
    towerId: "tower-ivory-crest-a",
    level: 12,
    label: "Penthouse Level",
    unitIds: ["unit-ivory-crest-a-ph01"],
    isDemo: true,
  },
];

export const demoUnits: Unit[] = [
  {
    id: "unit-aurum-sky-a-1103",
    projectId: "project-aurum-sky",
    towerId: "tower-aurum-sky-a",
    floorId: "floor-aurum-sky-a-11",
    listingId: null,
    unitNumber: "1103",
    areaSqft: 1_985,
    bedrooms: 3,
    bathrooms: 3,
    priceInr: 26_500_000,
    status: "available",
    roomIds: [],
    isDemo: true,
  },
  {
    id: "unit-aurum-sky-a-1204",
    projectId: "project-aurum-sky",
    towerId: "tower-aurum-sky-a",
    floorId: "floor-aurum-sky-a-12",
    listingId: "listing-aurum-sky-1204",
    unitNumber: "1204",
    areaSqft: 2_140,
    bedrooms: 3,
    bathrooms: 3,
    priceInr: 28_500_000,
    status: "available",
    roomIds: [
      "room-aurum-1204-living",
      "room-aurum-1204-kitchen",
      "room-aurum-1204-primary",
      "room-aurum-1204-bedroom-2",
      "room-aurum-1204-bedroom-3",
    ],
    isDemo: true,
  },
  {
    id: "unit-courtyard-villas-07",
    projectId: "project-courtyard-villas",
    towerId: null,
    floorId: null,
    listingId: "listing-courtyard-villa-07",
    unitNumber: "Villa 07",
    areaSqft: 4_800,
    bedrooms: 4,
    bathrooms: 5,
    priceInr: 64_000_000,
    status: "available",
    roomIds: [
      "room-courtyard-07-living",
      "room-courtyard-07-kitchen",
      "room-courtyard-07-primary",
      "room-courtyard-07-bedroom-2",
      "room-courtyard-07-bedroom-3",
      "room-courtyard-07-lounge",
    ],
    isDemo: true,
  },
  {
    id: "unit-ivory-crest-a-ph01",
    projectId: "project-ivory-crest",
    towerId: "tower-ivory-crest-a",
    floorId: "floor-ivory-crest-a-ph",
    listingId: "listing-ivory-crest-ph01",
    unitNumber: "PH01",
    areaSqft: 6_200,
    bedrooms: 5,
    bathrooms: 6,
    priceInr: 97_500_000,
    status: "reserved",
    roomIds: [
      "room-ivory-ph01-living",
      "room-ivory-ph01-dining",
      "room-ivory-ph01-kitchen",
      "room-ivory-ph01-primary",
      "room-ivory-ph01-terrace",
    ],
    isDemo: true,
  },
];

export const demoRooms: Room[] = [
  {
    id: "room-aurum-1204-living",
    unitId: "unit-aurum-sky-a-1204",
    name: "Living & Dining",
    type: "living",
    areaSqft: 420,
    dimensions: "21 ft × 20 ft",
    isDemo: true,
  },
  {
    id: "room-aurum-1204-kitchen",
    unitId: "unit-aurum-sky-a-1204",
    name: "Kitchen",
    type: "kitchen",
    areaSqft: 180,
    dimensions: "15 ft × 12 ft",
    isDemo: true,
  },
  {
    id: "room-aurum-1204-primary",
    unitId: "unit-aurum-sky-a-1204",
    name: "Primary Bedroom",
    type: "bedroom",
    areaSqft: 210,
    dimensions: "15 ft × 14 ft",
    isDemo: true,
  },
  {
    id: "room-aurum-1204-bedroom-2",
    unitId: "unit-aurum-sky-a-1204",
    name: "Bedroom Two",
    type: "bedroom",
    areaSqft: 150,
    dimensions: "12 ft 6 in × 12 ft",
    isDemo: true,
  },
  {
    id: "room-aurum-1204-bedroom-3",
    unitId: "unit-aurum-sky-a-1204",
    name: "Bedroom Three",
    type: "bedroom",
    areaSqft: 145,
    dimensions: "12 ft × 12 ft",
    isDemo: true,
  },
  {
    id: "room-courtyard-07-living",
    unitId: "unit-courtyard-villas-07",
    name: "Living Pavilion",
    type: "living",
    areaSqft: 520,
    dimensions: "26 ft × 20 ft",
    isDemo: true,
  },
  {
    id: "room-courtyard-07-kitchen",
    unitId: "unit-courtyard-villas-07",
    name: "Kitchen & Breakfast",
    type: "kitchen",
    areaSqft: 240,
    isDemo: true,
  },
  {
    id: "room-courtyard-07-primary",
    unitId: "unit-courtyard-villas-07",
    name: "Primary Suite",
    type: "bedroom",
    areaSqft: 260,
    isDemo: true,
  },
  {
    id: "room-courtyard-07-bedroom-2",
    unitId: "unit-courtyard-villas-07",
    name: "Garden Bedroom",
    type: "bedroom",
    areaSqft: 190,
    isDemo: true,
  },
  {
    id: "room-courtyard-07-bedroom-3",
    unitId: "unit-courtyard-villas-07",
    name: "Courtyard Bedroom",
    type: "bedroom",
    areaSqft: 175,
    isDemo: true,
  },
  {
    id: "room-courtyard-07-lounge",
    unitId: "unit-courtyard-villas-07",
    name: "Family Lounge",
    type: "lounge",
    areaSqft: 210,
    isDemo: true,
  },
  {
    id: "room-ivory-ph01-living",
    unitId: "unit-ivory-crest-a-ph01",
    name: "Grand Living",
    type: "living",
    areaSqft: 780,
    isDemo: true,
  },
  {
    id: "room-ivory-ph01-dining",
    unitId: "unit-ivory-crest-a-ph01",
    name: "Dining Salon",
    type: "dining",
    areaSqft: 320,
    isDemo: true,
  },
  {
    id: "room-ivory-ph01-kitchen",
    unitId: "unit-ivory-crest-a-ph01",
    name: "Chef's Kitchen",
    type: "kitchen",
    areaSqft: 280,
    isDemo: true,
  },
  {
    id: "room-ivory-ph01-primary",
    unitId: "unit-ivory-crest-a-ph01",
    name: "Primary Suite",
    type: "bedroom",
    areaSqft: 410,
    isDemo: true,
  },
  {
    id: "room-ivory-ph01-terrace",
    unitId: "unit-ivory-crest-a-ph01",
    name: "Sky Terrace",
    type: "terrace",
    areaSqft: 1_200,
    isDemo: true,
  },
];

export function getListingById(id: string): Listing | undefined {
  return demoListings.find((listing) => listing.id === id);
}

export function getListingBySlug(slug: string): Listing | undefined {
  return demoListings.find((listing) => listing.slug === slug);
}

export function getProjectById(id: string): Project | undefined {
  return demoProjects.find((project) => project.id === id);
}

export function getUnitById(id: string): Unit | undefined {
  return demoUnits.find((unit) => unit.id === id);
}

export function getRoomsForUnit(unitId: string): Room[] {
  return demoRooms.filter((room) => room.unitId === unitId);
}