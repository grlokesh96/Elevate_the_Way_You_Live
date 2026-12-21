import type { Listing } from "@/types";

export const COMPARE_MAX_ITEMS = 4;

export interface CompareRowDefinition {
  id: string;
  label: string;
  getValue: (listing: Listing) => string;
  getSortValue?: (listing: Listing) => number;
  /** If true, identical values are not visually highlighted. */
  highlightDifferences?: boolean;
}

export function getCarpetAreaSqft(listing: Listing): number {
  if (listing.category === "residential-plot") {
    return listing.areaSqft;
  }
  if (listing.category === "commercial-property") {
    return Math.round(listing.areaSqft * 0.84);
  }
  return Math.round(listing.areaSqft * 0.78);
}

export function getParkingLabel(listing: Listing): string {
  const parkingFeature = listing.features.find((feature) =>
    /car park|parking|garage/i.test(feature),
  );
  if (parkingFeature) return parkingFeature;
  if (listing.amenities.includes("parking")) return "Parking available";
  return "Not specified";
}

export function getPricePerSqftLabel(listing: Listing): string {
  const value = getPricePerSqft(listing);
  return value > 0 ? `₹${Math.round(value).toLocaleString("en-IN")} / sq. ft.` : "—";
}

export function getPricePerSqft(listing: Listing): number {
  if (listing.areaSqft <= 0) return 0;
  return listing.priceInr / listing.areaSqft;
}

export function getAmenitiesLabel(listing: Listing): string {
  return listing.amenities.join(",");
}

export const COMPARE_ROWS: CompareRowDefinition[] = [
  {
    id: "price",
    label: "Price",
    getValue: (listing) =>
      `${formatInr(listing.priceInr)} · ${formatInrCrore(listing.priceInr)}`,
    getSortValue: (listing) => listing.priceInr,
  },
  {
    id: "location",
    label: "Location",
    getValue: (listing) =>
      `${listing.location.locality}, Hyderabad`,
  },
  {
    id: "type",
    label: "Property type",
    getValue: (listing) =>
      PROPERTY_CATEGORY_LABELS[listing.category],
  },
  {
    id: "built-up",
    label: "Built-up area",
    getValue: (listing) => formatAreaSqft(listing.areaSqft),
    getSortValue: (listing) => listing.areaSqft,
  },
  {
    id: "carpet",
    label: "Carpet area",
    getValue: (listing) => formatAreaSqft(getCarpetAreaSqft(listing)),
    getSortValue: getCarpetAreaSqft,
  },
  {
    id: "bedrooms",
    label: "Bedrooms",
    getValue: (listing) =>
      listing.bedrooms ? `${listing.bedrooms} BHK` : "Land / Office",
    getSortValue: (listing) => listing.bedrooms ?? 0,
  },
  {
    id: "bathrooms",
    label: "Bathrooms",
    getValue: (listing) =>
      listing.bathrooms ? String(listing.bathrooms) : "—",
    getSortValue: (listing) => listing.bathrooms ?? 0,
  },
  {
    id: "parking",
    label: "Parking",
    getValue: getParkingLabel,
  },
  {
    id: "amenities",
    label: "Amenities",
    getValue: (listing) =>
      listing.amenities
        .map((amenity) => AMENITY_LABELS[amenity])
        .join(", "),
  },
  {
    id: "price-per-sqft",
    label: "Price per sq. ft.",
    getValue: getPricePerSqftLabel,
    getSortValue: getPricePerSqft,
  },
  {
    id: "possession",
    label: "Possession date",
    getValue: (listing) => listing.possessionLabel,
  },
  {
    id: "construction",
    label: "Construction status",
    getValue: (listing) =>
      PROJECT_STATUS_LABELS[listing.constructionStatus],
  },
];

export function isRowDifferent(
  listings: Listing[],
  row: CompareRowDefinition,
): boolean {
  if (listings.length < 2) return false;
  const values = new Set(listings.map(row.getValue));
  return values.size > 1;
}

export function getComparisonUrl(
  pathname: string,
  ids: string[],
): string {
  const params = new URLSearchParams();
  if (ids.length > 0) params.set("ids", ids.join(","));
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function parseComparisonIds(params: URLSearchParams): string[] {
  return (params.get("ids") ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, COMPARE_MAX_ITEMS);
}

export function getEmiUrl(listingId?: string | null): string {
  if (!listingId) return "/emi-calculator";
  return `/emi-calculator?property=${encodeURIComponent(listingId)}`;
}

import { AMENITY_LABELS } from "@/constants/amenities";
import { PROJECT_STATUS_LABELS } from "@/constants/property";
import { PROPERTY_CATEGORY_LABELS } from "@/constants/site";
import { formatAreaSqft, formatInr, formatInrCrore } from "@/lib/utils";