import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { PropertyCard } from "@/components/properties/property-card";
import { PropertyGallery } from "@/components/properties/property-gallery";
import { demoListings, getListingBySlug, getProjectById } from "@/data";
import { getListingDetail } from "@/data/listing-details";
import {
  buildCatalogueUrl,
  countCatalogueFilters,
  DEFAULT_CATALOGUE_FILTERS,
  getCatalogueResults,
  paginateListings,
  parseCatalogueFilters,
  serializeCatalogueFilters,
  type CatalogueFilters,
} from "@/lib/property-catalogue";
import { calculateDownPayment, calculateEmi } from "@/lib/emi";
import { formatInr } from "@/lib/utils";

const REQUIRED_LOCALITIES = [
  "Gachibowli",
  "HITEC City",
  "Kokapet",
  "Financial District",
  "Kondapur",
  "Madhapur",
  "Narsingi",
  "Tellapur",
  "Manikonda",
  "Jubilee Hills",
];

const catalogueFilters = (
  overrides: Partial<CatalogueFilters>,
): CatalogueFilters => ({
  ...DEFAULT_CATALOGUE_FILTERS,
  ...overrides,
});

describe("Phase 04 property catalogue", () => {
  it("covers at least 12 properties including every required locality", () => {
    expect(demoListings.length).toBeGreaterThanOrEqual(12);

    const localities = new Set(
      demoListings.map((listing) => listing.location.locality),
    );
    for (const locality of REQUIRED_LOCALITIES) {
      expect(localities.has(locality)).toBe(true);
    }
  });

  it("has a unique working slug and detail record for every listing", () => {
    const slugs = new Set(demoListings.map((listing) => listing.slug));
    expect(slugs.size).toBe(demoListings.length);

    for (const listing of demoListings) {
      expect(getListingBySlug(listing.slug)?.id).toBe(listing.id);
      const detail = getListingDetail(listing);
      expect(detail.listingId).toBe(listing.id);
      expect(detail.brochureFile).toContain(`/brochures/`);
      expect(detail.masterPlanFile).toContain(`/floor-plans/`);
      expect(detail.specifications.length).toBeGreaterThan(0);
      expect(detail.landmarks.length).toBeGreaterThan(0);
      expect(detail.paymentPlan.length).toBeGreaterThan(0);
    }

    expect(getListingBySlug("not-a-real-property")).toBeUndefined();
  });

  it("preserves combined filters through a shareable URL", () => {
    const filters = catalogueFilters({
      query: "sky",
      location: "Kokapet",
      category: "luxury-apartment",
      minPrice: "10000000",
      maxPrice: "50000000",
      bedrooms: "3",
      minArea: "2000",
      status: "under-construction",
      possession: "2027",
      amenities: ["swimming-pool", "parking"],
      sort: "price-desc",
      page: 2,
      view: "list",
    });

    const url = buildCatalogueUrl("/properties", filters);
    const restored = parseCatalogueFilters(
      new URLSearchParams(url.split("?")[1]),
    );

    expect(restored).toEqual(filters);
    expect(countCatalogueFilters(restored)).toBeGreaterThan(5);
    expect(serializeCatalogueFilters(restored).get("location")).toBe(
      "Kokapet",
    );
  });

  it("sorts by price, newest and area", () => {
    const priceAsc = getCatalogueResults(
      demoListings,
      catalogueFilters({ sort: "price-asc" }),
    );
    const priceDesc = getCatalogueResults(
      demoListings,
      catalogueFilters({ sort: "price-desc" }),
    );
    const areaDesc = getCatalogueResults(
      demoListings,
      catalogueFilters({ sort: "area-desc" }),
    );
    const newest = getCatalogueResults(
      demoListings,
      catalogueFilters({ sort: "newest" }),
    );

    expect(priceAsc[0].priceInr).toBeLessThanOrEqual(
      priceAsc[priceAsc.length - 1].priceInr,
    );
    expect(priceDesc[0].priceInr).toBeGreaterThanOrEqual(
      priceDesc[priceDesc.length - 1].priceInr,
    );
    expect(areaDesc[0].areaSqft).toBeGreaterThanOrEqual(
      areaDesc[areaDesc.length - 1].areaSqft,
    );
    expect(
      getListingDetail(newest[0]).publishedAt >=
        getListingDetail(newest[newest.length - 1]).publishedAt,
    ).toBe(true);
  });

  it("paginates the full catalogue without losing results", () => {
    const sorted = getCatalogueResults(demoListings, DEFAULT_CATALOGUE_FILTERS);
    const first = paginateListings(sorted, 1, 6);
    const second = paginateListings(sorted, 2, 6);
    const last = paginateListings(sorted, 99, 6);

    expect(first.items).toHaveLength(6);
    expect(first.totalPages).toBe(Math.ceil(sorted.length / 6));
    expect(first.items[0].id).not.toBe(second.items[0].id);
    expect(last.currentPage).toBe(last.totalPages);
    expect(last.items.length).toBeGreaterThan(0);
  });

  it("formats INR pricing for Indian digit grouping", () => {
    expect(formatInr(28_500_000)).toContain("₹");
    expect(formatInr(28_500_000)).toContain("2,85,00,000");
  });

  it("calculates a reducing-balance EMI", () => {
    const principal = calculateDownPayment(10_000_000, 20);
    expect(principal).toBe(2_000_000);

    const result = calculateEmi(8_000_000, 8.75, 20);
    expect(result.months).toBe(240);
    expect(result.monthlyEmi).toBeGreaterThan(0);
    expect(result.totalInterest).toBeGreaterThan(0);
    expect(result.totalPayment).toBeGreaterThan(8_000_000);

    const zeroInterest = calculateEmi(1_200_000, 0, 10);
    expect(zeroInterest.monthlyEmi).toBe(10_000);
    expect(zeroInterest.totalInterest).toBe(0);
  });

  it("has a real generated PDF brochure for every listing", () => {
    for (const listing of demoListings) {
      const detail = getListingDetail(listing);
      const filePath = path.join(
        process.cwd(),
        "public",
        detail.brochureFile.replace(/^\//, ""),
      );
      expect(existsSync(filePath)).toBe(true);
      expect(statSync(filePath).size).toBeGreaterThan(500);
      expect(readFileSync(filePath, "utf8").startsWith("%PDF-1.4")).toBe(true);

      const masterPlanPath = path.join(
        process.cwd(),
        "public",
        detail.masterPlanFile.replace(/^\//, ""),
      );
      expect(existsSync(masterPlanPath)).toBe(true);
      expect(readFileSync(masterPlanPath, "utf8")).toContain("<svg");
    }
  });

  it("links a listing to its project where relevant", () => {
    const listing = getListingBySlug("aurum-sky-1204-gachibowli")!;
    const project = getProjectById(listing.projectId!);
    expect(project?.slug).toBe("the-aurum-sky-residences");

    render(<PropertyCard listing={listing} />);
    expect(
      screen.getByRole("link", { name: /View Details/i }),
    ).toHaveAttribute("href", `/properties/${listing.slug}`);
    expect(
      screen.getByRole("link", { name: project!.name }),
    ).toHaveAttribute("href", `/projects/${project!.slug}`);
  });

  it("provides working gallery controls", async () => {
    const user = userEvent.setup();
    const listing = getListingBySlug("aurum-sky-1204-gachibowli")!;
    render(
      <PropertyGallery
        images={listing.gallery}
        propertyName={listing.title}
      />,
    );

    expect(screen.getByText(`1 / ${listing.gallery.length}`)).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Next property image" }),
    );
    expect(screen.getByText(`2 / ${listing.gallery.length}`)).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Previous property image" }),
    );
    expect(screen.getByText(`1 / ${listing.gallery.length}`)).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Show property image 3" }),
    );
    expect(screen.getByText(`3 / ${listing.gallery.length}`)).toBeInTheDocument();
  });
});