/**
 * Authoritative fixture export for the Rust rebuild.
 *
 * The TypeScript application is the reference implementation. This script
 * serialises its deterministic domain data and behaviour into JSON fixtures
 * that `elevora-core` embeds (catalogue + content) and verifies against
 * (inventory, EMI, search, booking, explorer). Nothing here is hand-maintained:
 * run `npx tsx rust/fixtures/export-fixtures.ts` after any data change.
 */
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { demoFloors, demoListings, demoProjects, demoRooms, demoTowers, demoUnits } from "@/data";
import {
  INVENTORY_TOWERS,
  demoInventoryUnits,
  getInventoryRooms,
  hashInventoryId,
} from "@/data/inventory";
import { getListingDetail } from "@/data/listing-details";
import { floorPlanLayouts } from "@/data/floor-plans";
import type { DimensionedRoom } from "@/types/floor-plan";
import {
  AMENITY_SHOWCASE,
  CATEGORY_COLORS,
  FAQ_ITEMS,
  LOCATION_ADVANTAGES,
  LOCATION_CATEGORY_LABELS,
  SAMPLE_TESTIMONIALS,
} from "@/data/home-content";
import { AMENITY_IDS, AMENITY_LABELS } from "@/constants/amenities";
import {
  BOOKING_DEMO_NOTICE,
  BOOKING_HORIZON_DAYS,
  BOOKING_LEAD_DAYS,
  BOOKING_MAX_VISITORS,
  BOOKING_SLOT_CAPACITY,
  BOOKING_TIMEZONE,
  TIME_SLOTS,
  VISIT_TYPE_LABELS,
} from "@/constants/booking";
import { POSSESSION_FILTER_OPTIONS, PROJECT_STATUS_LABELS } from "@/constants/property";
import {
  DEMO_NOTICE,
  PRIMARY_NAV_LINKS,
  PROPERTY_CATEGORIES,
  PROPERTY_CATEGORY_LABELS,
  TOOL_NAV_LINKS,
  LEGAL_NAV_LINKS,
  HOME_SECTION_LINKS,
  SITE,
} from "@/constants/site";
import {
  AUTH_COOKIE_MAX_AGE,
  AUTH_COOKIE_NAME,
  DEMO_AUTH_STORAGE,
  DEMO_PASSWORD,
  DEMO_PROFILE_SEEDS,
} from "@/constants/auth";
import {
  CUSTOMIZATION_DISCLAIMER,
  FLOORING_OPTIONS,
  FURNITURE_STYLES,
  LIGHTING_MODES,
  TOUR_ROOM_FEATURES,
  TOUR_ROOM_LABELS,
  WALL_COLORS,
} from "@/constants/virtual-tour";
import { getConnectedRoomIds, getTourRooms } from "@/lib/virtual-tour-rooms";
import {
  buildAmortizationSchedule,
  buildYearlyRepayment,
  calculateDownPayment,
  calculateEmi,
  clampLoanAmount,
  validateEmiInputs,
} from "@/lib/emi";
import {
  buildCatalogueUrl,
  getCatalogueResults,
  paginateListings,
  parseCatalogueFilters,
  serializeCatalogueFilters,
} from "@/lib/property-catalogue";
import {
  buildExplorerUrl,
  getExplorerSelectionLabel,
  parseExplorerSelection,
} from "@/lib/explorer-selection";
import {
  addDaysToDateString,
  getAvailableTimeSlots,
  isBookableDate,
  isSunday,
} from "@/lib/booking-schedule";
import { filterListings } from "@/lib/property-search";

export const FIXTURE_DIR = dirname(new URL(import.meta.url).pathname);

function assertDefined<T>(label: string, value: T | undefined | null): T {
  if (value === undefined || value === null) {
    throw new Error(`fixture field ${label} is missing — check the import source`);
  }
  return value;
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(canonical).join(",")}]`;
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries
      .map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function writeJson(name: string, value: unknown) {
  const body = `${JSON.stringify(value, null, 2)}\n`;
  writeFileSync(join(FIXTURE_DIR, name), body, "utf8");
  return createHash("sha256").update(canonical(value)).digest("hex");
}

mkdirSync(FIXTURE_DIR, { recursive: true });

/* ------------------------------ catalogue ------------------------------ */

const listingDetails = demoListings.map((listing) => getListingDetail(listing));

const catalog = {
  generatedFrom: "src/data + src/constants (TypeScript reference)",
  site: {
    ...SITE,
    primaryNav: PRIMARY_NAV_LINKS,
    toolNav: TOOL_NAV_LINKS,
    legalNav: LEGAL_NAV_LINKS,
    homeSections: HOME_SECTION_LINKS,
    demoNotice: DEMO_NOTICE,
    categoryLabels: PROPERTY_CATEGORY_LABELS,
    categories: PROPERTY_CATEGORIES,
  },
  labels: {
    amenities: AMENITY_LABELS,
    amenityIds: AMENITY_IDS,
    projectStatus: PROJECT_STATUS_LABELS,
    possessionOptions: POSSESSION_FILTER_OPTIONS,
    visitTypes: VISIT_TYPE_LABELS,
    bookingDemoNotice: BOOKING_DEMO_NOTICE,
    booking: {
      timezone: BOOKING_TIMEZONE,
      slotCapacity: BOOKING_SLOT_CAPACITY,
      maxVisitors: BOOKING_MAX_VISITORS,
      leadDays: BOOKING_LEAD_DAYS,
      horizonDays: BOOKING_HORIZON_DAYS,
      timeSlots: TIME_SLOTS,
    },
    auth: {
      storage: DEMO_AUTH_STORAGE,
      cookieName: AUTH_COOKIE_NAME,
      cookieMaxAge: AUTH_COOKIE_MAX_AGE,
      demoPassword: assertDefined("demoPassword", DEMO_PASSWORD),
      profileSeeds: assertDefined("profileSeeds", DEMO_PROFILE_SEEDS),
    },
    tour: {
      wallColors: WALL_COLORS,
      flooring: FLOORING_OPTIONS,
      furniture: FURNITURE_STYLES,
      lighting: LIGHTING_MODES,
      roomLabels: TOUR_ROOM_LABELS,
      roomFeatures: TOUR_ROOM_FEATURES,
      disclaimer: assertDefined("tourDisclaimer", CUSTOMIZATION_DISCLAIMER),
      roomOrder: Object.fromEntries(
        floorPlanLayouts.map((plan) => [
          plan.id,
          assertDefined(
            `tourOrder:${plan.id}`,
            getTourRooms(plan).map((room) => room.id),
          ),
        ]),
      ),
      connections: Object.fromEntries(
        floorPlanLayouts.map((plan) => [
          plan.id,
          Object.fromEntries(
            assertDefined(`tourConnections:${plan.id}`, plan.rooms).map((room: DimensionedRoom) => [
              room.id,
              assertDefined(
                `tourConnections:${plan.id}:${room.id}`,
                getConnectedRoomIds(plan, room.id),
              ),
            ]),
          ),
        ]),
      ),
    },
    locationCategories: LOCATION_CATEGORY_LABELS,
    locationCategoryColors: CATEGORY_COLORS,
  },
  listings: demoListings,
  projects: demoProjects,
  towers: demoTowers,
  floors: demoFloors,
  units: demoUnits,
  rooms: demoRooms,
  listingDetails,
  floorPlans: floorPlanLayouts,
  content: {
    amenities: AMENITY_SHOWCASE,
    locationAdvantages: LOCATION_ADVANTAGES,
    testimonials: SAMPLE_TESTIMONIALS,
    faq: FAQ_ITEMS,
  },
};

const catalogChecksum = writeJson("catalog.json", catalog);

/* ------------------------------ inventory ------------------------------ */

const inventory = {
  projectId: "project-elevora-sky-gardens",
  projectSlug: "elevora-sky-gardens",
  floorCount: 20,
  unitsPerFloor: 4,
  towers: INVENTORY_TOWERS,
  units: demoInventoryUnits.map((unit) => ({
    id: unit.id,
    projectId: unit.projectId,
    towerId: unit.towerId,
    floorId: unit.floorId,
    listingId: unit.listingId,
    unitNumber: unit.unitNumber,
    areaSqft: unit.areaSqft,
    bedrooms: unit.bedrooms,
    bathrooms: unit.bathrooms,
    priceInr: unit.priceInr,
    status: unit.status,
    roomIds: unit.roomIds,
    towerCode: unit.towerCode,
    floorNumber: unit.floorNumber,
    sequence: unit.sequence,
    configuration: unit.configuration,
    carpetAreaSqft: unit.carpetAreaSqft,
    builtUpAreaSqft: unit.builtUpAreaSqft,
    facing: unit.facing,
    interiorImage: unit.interiorImage,
    isDemo: unit.isDemo,
    hash: hashInventoryId(unit.id),
  })),
};

const inventoryChecksum = writeJson("inventory.json", inventory);

const inventoryRoomSamples = {
  "A-12-03": getInventoryRooms("A-12-03"),
  "B-05-01": getInventoryRooms("B-05-01"),
  "C-20-04": getInventoryRooms("C-20-04"),
};
const inventoryRoomsChecksum = writeJson("inventory-rooms.json", inventoryRoomSamples);

/* --------------------------------- EMI --------------------------------- */

const emiCases = [
  { principal: 28_500_000, rate: 8.5, years: 20 },
  { principal: 64_000_000, rate: 9.25, years: 25 },
  { principal: 5_000_000, rate: 0, years: 10 },
  { principal: 12_000_000, rate: 7.4, years: 15 },
  { principal: 1, rate: 50, years: 1 },
].map((input) => {
  const result = calculateEmi(input.principal, input.rate, input.years);
  return {
    input,
    result,
    monthly: buildAmortizationSchedule(input.principal, input.rate, input.years),
    yearly: buildYearlyRepayment(input.principal, input.rate, input.years),
  };
});

const emi = {
  cases: emiCases,
  downPayment: [30, 25, 10, 0, 100].map((percent) => ({
    percent,
    price: 28_500_000,
    value: calculateDownPayment(28_500_000, percent),
    loan: clampLoanAmount(
      28_500_000,
      calculateDownPayment(28_500_000, percent),
    ),
  })),
  validation: [
    {
      input: {
        propertyPrice: 28_500_000,
        downPayment: 8_550_000,
        loanAmount: 19_950_000,
        annualRate: 8.5,
        tenureYears: 20,
      },
      expected: validateEmiInputs({
        propertyPrice: 28_500_000,
        downPayment: 8_550_000,
        loanAmount: 19_950_000,
        annualRate: 8.5,
        tenureYears: 20,
      }),
    },
    {
      input: {
        propertyPrice: 28_500_000,
        downPayment: 30_000_000,
        loanAmount: -1_500_000,
        annualRate: 51,
        tenureYears: 2.5,
      },
      expected: validateEmiInputs({
        propertyPrice: 28_500_000,
        downPayment: 30_000_000,
        loanAmount: -1_500_000,
        annualRate: 51,
        tenureYears: 2.5,
      }),
    },
  ],
};
const emiChecksum = writeJson("emi.json", emi);

/* --------------------------- search + catalogue --------------------------- */

const catalogueQueries = [
  "",
  "q=gachibowli",
  "location=Kokapet",
  "type=premium-villa",
  "beds=3&sort=price-asc",
  "min=20000000&max=60000000&sort=price-desc",
  "amenities=swimming-pool,parking&sort=area-desc",
  "possession=ready&view=list",
  "status=under-construction&page=2",
  "q=penthouse&page=3&view=map",
  "minArea=x&beds=any&location=all",
].map((query) => {
  const params = new URLSearchParams(query);
  const filters = parseCatalogueFilters(params);
  const results = getCatalogueResults(demoListings, filters);
  const page = paginateListings(results, filters.page);
  return {
    query,
    filters,
    serialized: serializeCatalogueFilters(filters).toString(),
    url: buildCatalogueUrl("/properties", filters),
    resultIds: results.map((listing) => listing.id),
    pageIds: page.items.map((listing) => listing.id),
    totalPages: page.totalPages,
    currentPage: page.currentPage,
  };
});

const search = {
  counts: {
    listings: demoListings.length,
    projects: demoProjects.length,
    towers: demoTowers.length,
    floors: demoFloors.length,
    units: demoUnits.length,
    rooms: demoRooms.length,
    inventoryUnits: demoInventoryUnits.length,
    listingDetails: listingDetails.length,
    floorPlans: floorPlanLayouts.length,
    seedRecords:
      demoListings.length +
      demoProjects.length +
      demoTowers.length +
      demoFloors.length +
      demoUnits.length +
      demoRooms.length,
  },
  queries: catalogueQueries,
  filters: [
    { query: "gachibowli" },
    { query: "", minPrice: "20000000", maxPrice: "60000000" },
    { query: "", bedrooms: "3" },
    { query: "", amenities: ["swimming-pool", "parking"] },
  ].map((override) => {
    const base = {
      query: "",
      location: "all",
      category: "all",
      minPrice: "",
      maxPrice: "",
      bedrooms: "any",
      minArea: "",
      status: "all",
      possession: "any",
      amenities: [] as string[],
    };
    const merged = { ...base, ...override } as typeof base;
    return {
      filters: merged,
      ids: filterListings(demoListings, merged as never).map((l) => l.id),
    };
  }),
};
const searchChecksum = writeJson("search.json", search);

/* ------------------------------ explorer ------------------------------ */

const explorerQueries = [
  "tower=A&floor=12&unit=A-12-03",
  "unit=A-12-03",
  "tower=B&floor=7",
  "tower=z&floor=99",
  "floor=0",
  "unit=B-01-01&isolate=3",
  "tower=C&floor=20&isolate=20",
];
const explorer = {
  defaultSelection: { tower: "A", floor: 12, unitId: null, isolatedFloor: null },
  cases: explorerQueries.map((query) => {
    const selection = parseExplorerSelection(new URLSearchParams(query));
    return {
      query,
      selection,
      label: getExplorerSelectionLabel(selection),
      url: buildExplorerUrl("/explore-3d", selection),
    };
  }),
};
const explorerChecksum = writeJson("explorer.json", explorer);

/* ------------------------------- booking ------------------------------- */

const fixedNow = new Date("2026-12-26T04:30:00.000Z"); // 10:00 IST
const bookingDates = Array.from({ length: 92 }, (_, index) => index - 1).map((offset) => {
  const date = addDaysToDateString("2026-12-26", offset);
  return {
    date,
    bookable: isBookableDate(date, fixedNow),
    sunday: isSunday(date),
    slots: getAvailableTimeSlots(date, fixedNow),
  };
});

const booking = {
  timezone: BOOKING_TIMEZONE,
  capacity: BOOKING_SLOT_CAPACITY,
  leadDays: BOOKING_LEAD_DAYS,
  horizonDays: BOOKING_HORIZON_DAYS,
  slots: TIME_SLOTS,
  today: "2026-12-26",
  cases: bookingDates,
};
const bookingChecksum = writeJson("booking.json", booking);

/* ------------------------------- manifest ------------------------------ */

const manifest = {
  source: "TypeScript reference (e1b236a3dc47)",
  generatedAt: "2026-12-26T00:00:00.000Z",
  counts: search.counts,
  checksums: {
    catalog: catalogChecksum,
    inventory: inventoryChecksum,
    inventoryRooms: inventoryRoomsChecksum,
    emi: emiChecksum,
    search: searchChecksum,
    explorer: explorerChecksum,
    booking: bookingChecksum,
  },
};
writeJson("manifest.json", manifest);

console.log(
  `fixtures written: ${search.counts.listings} listings, ${search.counts.projects} projects, ` +
    `${search.counts.inventoryUnits} inventory units, ${search.counts.seedRecords} seed records`,
);
