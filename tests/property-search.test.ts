import { describe, expect, it } from "vitest";

import { PROPERTY_CATEGORIES } from "@/constants/site";
import {
  demoFloors,
  demoListings,
  demoProjects,
  demoRooms,
  demoTowers,
  demoUnits,
} from "@/data";
import {
  countActiveFilters,
  DEFAULT_SEARCH_FILTERS,
  filterListings,
  type PropertySearchFilters,
} from "@/lib/property-search";
import { enquirySchema, newsletterSchema } from "@/lib/validations";

const filters = (
  overrides: Partial<PropertySearchFilters>,
): PropertySearchFilters => ({
  ...DEFAULT_SEARCH_FILTERS,
  ...overrides,
});

describe("12-listing demonstration collection", () => {
  it("contains exactly 12 fictional listings across all categories", () => {
    expect(demoListings).toHaveLength(12);
    expect(demoListings.every((listing) => listing.isDemo)).toBe(true);
    expect(demoListings.every((listing) => listing.gallery.length > 0)).toBe(true);
    expect(new Set(demoListings.map((listing) => listing.id)).size).toBe(12);

    const categories = new Set(demoListings.map((listing) => listing.category));
    for (const category of PROPERTY_CATEGORIES) {
      expect(categories.has(category)).toBe(true);
    }
  });

  it("preserves canonical Phase 01 IDs and stable relationships", () => {
    const projectIds = new Set(demoProjects.map((project) => project.id));
    const unitIds = new Set(demoUnits.map((unit) => unit.id));

    expect(demoListings.some((listing) => listing.id === "listing-aurum-sky-1204")).toBe(true);
    expect(demoUnits.some((unit) => unit.id === "unit-aurum-sky-a-1204")).toBe(true);

    for (const listing of demoListings) {
      expect(projectIds.has(listing.projectId!)).toBe(true);
      expect(listing.priceInr).toBeGreaterThan(0);
      expect(listing.areaSqft).toBeGreaterThan(0);
      expect(listing.location.city).toBe("Hyderabad");
      expect(listing.amenities.length).toBeGreaterThan(0);
      if (listing.unitId) expect(unitIds.has(listing.unitId)).toBe(true);
    }

    for (const floor of demoFloors) {
      expect(demoTowers.some((tower) => tower.id === floor.towerId)).toBe(true);
    }
    for (const room of demoRooms) {
      expect(unitIds.has(room.unitId)).toBe(true);
    }
  });

  it("includes a featured subset that shares the same source", () => {
    const featured = demoListings.filter((listing) => listing.featured);
    expect(featured.length).toBeGreaterThanOrEqual(5);
    expect(featured.every((listing) => demoListings.includes(listing))).toBe(true);
  });
});

describe("property search", () => {
  it("finds listings by location text", () => {
    const results = filterListings(
      demoListings,
      filters({ query: "gachibowli" }),
    );
    expect(results.length).toBeGreaterThan(0);
    expect(
      results.every((listing) =>
        `${listing.title} ${listing.location.locality}`
          .toLowerCase()
          .includes("gachibowli"),
      ),
    ).toBe(true);
  });

  it("applies budget, bedrooms, area, status and amenity filters", () => {
    const results = filterListings(
      demoListings,
      filters({
        minPrice: "20000000",
        maxPrice: "40000000",
        bedrooms: "3",
        minArea: "2000",
        status: "ready-to-move",
        amenities: ["swimming-pool", "parking"],
      }),
    );

    expect(results.length).toBeGreaterThan(0);
    for (const listing of results) {
      expect(listing.priceInr).toBeGreaterThanOrEqual(20_000_000);
      expect(listing.priceInr).toBeLessThanOrEqual(40_000_000);
      expect(listing.bedrooms).toBeGreaterThanOrEqual(3);
      expect(listing.areaSqft).toBeGreaterThanOrEqual(2_000);
      expect(listing.constructionStatus).toBe("ready-to-move");
      expect(listing.amenities).toContain("swimming-pool");
      expect(listing.amenities).toContain("parking");
    }
  });

  it("returns a well-defined empty result for impossible budgets", () => {
    const results = filterListings(
      demoListings,
      filters({ minPrice: "500000000", maxPrice: "600000000" }),
    );
    expect(results).toEqual([]);
    expect(countActiveFilters(filters({ minPrice: "500000000" }))).toBe(1);
  });

  it("matches possession filters using sample possession dates", () => {
    const by2027 = filterListings(
      demoListings,
      filters({ possession: "2027" }),
    );
    expect(by2027.length).toBeGreaterThan(0);
    expect(
      by2027.every(
        (listing) =>
          listing.constructionStatus === "ready-to-move"
            ? true
            : Boolean(
                listing.possessionDate &&
                  Number(listing.possessionDate.slice(0, 4)) <= 2027,
              ),
      ),
    ).toBe(true);
  });
});

describe("local-only forms", () => {
  it("validates enquiry input", () => {
    expect(
      enquirySchema.safeParse({
        name: "A",
        email: "invalid",
        message: "short",
        consent: false,
      }).success,
    ).toBe(false);

    expect(
      enquirySchema.safeParse({
        name: "Ananya",
        email: "ananya@example.com",
        phone: "+91 90000 00000",
        message: "I would like to explore the fictional residence.",
        consent: true,
      }).success,
    ).toBe(true);
  });

  it("validates newsletter input and requires local-save consent", () => {
    expect(
      newsletterSchema.safeParse({
        name: "Meera",
        email: "meera@example.com",
        consent: false,
      }).success,
    ).toBe(false);

    expect(
      newsletterSchema.safeParse({
        name: "Meera",
        email: "meera@example.com",
        consent: true,
      }).success,
    ).toBe(true);
  });
});