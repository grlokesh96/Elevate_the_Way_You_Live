import { getListingDetail } from "@/data/listing-details";
import {
  DEFAULT_SEARCH_FILTERS,
  filterListings,
  type PropertySearchFilters,
} from "@/lib/property-search";
import { AMENITY_IDS } from "@/constants/amenities";
import type { AmenityId, Listing } from "@/types";

export const CATALOGUE_PAGE_SIZE = 6;

export type CatalogueSort =
  | "featured"
  | "newest"
  | "price-asc"
  | "price-desc"
  | "area-asc"
  | "area-desc";

export type CatalogueView = "grid" | "list" | "map";

export interface CatalogueFilters extends PropertySearchFilters {
  sort: CatalogueSort;
  page: number;
  view: CatalogueView;
}

export const DEFAULT_CATALOGUE_FILTERS: CatalogueFilters = {
  ...DEFAULT_SEARCH_FILTERS,
  sort: "featured",
  page: 1,
  view: "grid",
};

export const SORT_LABELS: Record<CatalogueSort, string> = {
  featured: "Featured",
  newest: "Newest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  "area-asc": "Area: small to large",
  "area-desc": "Area: large to small",
};

const SORTS = Object.keys(SORT_LABELS) as CatalogueSort[];

function isSort(value: string | null): value is CatalogueSort {
  return value !== null && SORTS.includes(value as CatalogueSort);
}

function isView(value: string | null): value is CatalogueView {
  return value === "grid" || value === "list" || value === "map";
}

function parsePositive(value: string | null): string {
  if (!value) return "";
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? String(number) : "";
}

export function parseCatalogueFilters(
  params: URLSearchParams,
): CatalogueFilters {
  const amenities = (params.get("amenities") ?? "")
    .split(",")
    .filter((value): value is AmenityId =>
      AMENITY_IDS.includes(value as AmenityId),
    );
  const pageValue = Number(params.get("page") ?? "1");
  const page =
    Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;

  return {
    query: params.get("q") ?? "",
    location: params.get("location") ?? "all",
    category: params.get("type") ?? "all",
    minPrice: parsePositive(params.get("min")),
    maxPrice: parsePositive(params.get("max")),
    bedrooms: params.get("beds") ?? "any",
    minArea: parsePositive(params.get("area")),
    status: params.get("status") ?? "all",
    possession: params.get("possession") ?? "any",
    amenities,
    sort: isSort(params.get("sort")) ? (params.get("sort") as CatalogueSort) : "featured",
    page,
    view: isView(params.get("view")) ? (params.get("view") as CatalogueView) : "grid",
  };
}

export function serializeCatalogueFilters(
  filters: CatalogueFilters,
): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.query.trim()) params.set("q", filters.query.trim());
  if (filters.location !== "all") params.set("location", filters.location);
  if (filters.category !== "all") params.set("type", filters.category);
  if (filters.minPrice) params.set("min", filters.minPrice);
  if (filters.maxPrice) params.set("max", filters.maxPrice);
  if (filters.bedrooms !== "any") params.set("beds", filters.bedrooms);
  if (filters.minArea) params.set("area", filters.minArea);
  if (filters.status !== "all") params.set("status", filters.status);
  if (filters.possession !== "any") params.set("possession", filters.possession);
  if (filters.amenities.length > 0) {
    params.set("amenities", filters.amenities.join(","));
  }
  if (filters.sort !== "featured") params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));
  if (filters.view !== "grid") params.set("view", filters.view);
  return params;
}

export function buildCatalogueUrl(
  pathname: string,
  filters: CatalogueFilters,
): string {
  const query = serializeCatalogueFilters(filters).toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function sortListings(
  listings: Listing[],
  sort: CatalogueSort,
): Listing[] {
  const sorted = [...listings];

  if (sort === "featured") {
    return sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
  }

  if (sort === "newest") {
    return sorted.sort((a, b) => {
      const dateA = getListingDetail(a).publishedAt;
      const dateB = getListingDetail(b).publishedAt;
      return dateB.localeCompare(dateA);
    });
  }

  if (sort === "price-asc") return sorted.sort((a, b) => a.priceInr - b.priceInr);
  if (sort === "price-desc") return sorted.sort((a, b) => b.priceInr - a.priceInr);
  if (sort === "area-asc") return sorted.sort((a, b) => a.areaSqft - b.areaSqft);
  return sorted.sort((a, b) => b.areaSqft - a.areaSqft);
}

export function getCatalogueResults(
  listings: Listing[],
  filters: CatalogueFilters,
): Listing[] {
  return sortListings(filterListings(listings, filters), filters.sort);
}

export function paginateListings<T>(
  listings: T[],
  page: number,
  pageSize: number = CATALOGUE_PAGE_SIZE,
): { items: T[]; totalPages: number; currentPage: number } {
  const totalPages = Math.max(1, Math.ceil(listings.length / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * pageSize;
  return {
    items: listings.slice(start, start + pageSize),
    totalPages,
    currentPage,
  };
}

export function countCatalogueFilters(filters: CatalogueFilters): number {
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
  if (filters.sort !== "featured") count += 1;
  count += filters.amenities.length;
  return count;
}

export function getListingPath(listing: Listing): string {
  return `/properties/${listing.slug}`;
}

export function getListingTitle(listing: Listing): string {
  return listing.title;
}

export function getListingsByLocality(listings: Listing[]): string[] {
  return Array.from(
    new Set(listings.map((listing) => listing.location.locality)),
  ).sort((a, b) => a.localeCompare(b));
}