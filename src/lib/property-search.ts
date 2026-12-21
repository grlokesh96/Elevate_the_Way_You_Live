import type { AmenityId, Listing, ProjectStatus } from "@/types";

export interface PropertySearchFilters {
  query: string;
  location: string;
  category: string;
  minPrice: string;
  maxPrice: string;
  bedrooms: string;
  minArea: string;
  status: string;
  possession: string;
  amenities: AmenityId[];
}

export const DEFAULT_SEARCH_FILTERS: PropertySearchFilters = {
  query: "",
  location: "all",
  category: "all",
  minPrice: "",
  maxPrice: "",
  bedrooms: "any",
  minArea: "",
  status: "all",
  possession: "any",
  amenities: [],
};

function matchesPossession(listing: Listing, possession: string): boolean {
  if (possession === "any") return true;
  if (possession === "ready") return listing.constructionStatus === "ready-to-move";
  if (!listing.possessionDate) return false;
  const year = Number(listing.possessionDate.slice(0, 4));
  return year <= Number(possession);
}

export function filterListings(
  listings: Listing[],
  filters: PropertySearchFilters,
): Listing[] {
  const query = filters.query.trim().toLowerCase();
  const minPrice = Number(filters.minPrice) || 0;
  const maxPrice = Number(filters.maxPrice) || Number.POSITIVE_INFINITY;
  const minBedrooms = filters.bedrooms === "any" ? 0 : Number(filters.bedrooms);
  const minArea = Number(filters.minArea) || 0;

  return listings.filter((listing) => {
    if (query) {
      const haystack = [
        listing.title,
        listing.location.locality,
        listing.summary,
        listing.category,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    if (filters.location !== "all" && listing.location.locality !== filters.location) {
      return false;
    }

    if (filters.category !== "all" && listing.category !== filters.category) {
      return false;
    }

    if (listing.priceInr < minPrice || listing.priceInr > maxPrice) return false;

    if (minBedrooms > 0) {
      if (listing.bedrooms === null || listing.bedrooms < minBedrooms) return false;
    }

    if (listing.areaSqft < minArea) return false;

    if (
      filters.status !== "all" &&
      listing.constructionStatus !== (filters.status as ProjectStatus)
    ) {
      return false;
    }

    if (!matchesPossession(listing, filters.possession)) return false;

    if (
      filters.amenities.length > 0 &&
      !filters.amenities.every((amenity) => listing.amenities.includes(amenity))
    ) {
      return false;
    }

    return true;
  });
}

export function countActiveFilters(filters: PropertySearchFilters): number {
  let count = 0;
  if (filters.query.trim()) count += 1;
  if (filters.location !== "all") count += 1;
  if (filters.category !== "all") count += 1;
  if (filters.minPrice) count += 1;
  if (filters.maxPrice) count += 1;
  if (filters.bedrooms !== "any") count += 1;
  if (filters.minArea) count += 1;
  if (filters.status !== "all") count += 1;
  if (filters.possession !== "any") count += 1;
  count += filters.amenities.length;
  return count;
}

export function formatPriceFilterLabel(value: string): string {
  const amount = Number(value);
  if (!amount) return "";
  if (amount >= 10_000_000) return `₹${(amount / 10_000_000).toFixed(2)} Cr`;
  return `₹${(amount / 100_000).toFixed(0)} L`;
}