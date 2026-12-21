/**
 * Shared Elevora domain types.
 *
 * IDs are stable, human-readable strings (for example `listing-aurum-sky-1204`).
 * Demo data and future Supabase seed data must use the exact same IDs so that
 * relationships survive when the local demo source is swapped for Supabase.
 */

export type EntityId = string;

export type PropertyCategory =
  | "luxury-apartment"
  | "premium-villa"
  | "gated-community"
  | "residential-plot"
  | "commercial-property"
  | "penthouse";

export type ListingStatus = "available" | "under-offer" | "sold";

export type ProjectStatus = "planned" | "under-construction" | "ready-to-move";

export type UnitStatus = "available" | "reserved" | "sold";

export type RoomType =
  | "living"
  | "dining"
  | "kitchen"
  | "bedroom"
  | "bathroom"
  | "study"
  | "lounge"
  | "balcony"
  | "terrace"
  | "utility";

export interface HyderabadLocation {
  /** Neighbourhood or micro-market, for example Gachibowli. */
  locality: string;
  city: "Hyderabad";
  state: "Telangana";
  country: "India";
  postalCode?: string;
}

export interface ListingImage {
  src: string;
  alt: string;
}

export interface Listing {
  id: EntityId;
  slug: string;
  title: string;
  category: PropertyCategory;
  status: ListingStatus;
  /** Price in Indian Rupees (INR), before taxes and registration. */
  priceInr: number;
  /** Saleable / built-up area in square feet, as applicable. */
  areaSqft: number;
  bedrooms: number | null;
  bathrooms: number | null;
  location: HyderabadLocation;
  summary: string;
  description: string;
  image: ListingImage;
  features: string[];
  projectId: EntityId | null;
  unitId: EntityId | null;
  /** True for every Phase 01 record: all data is fictional. */
  isDemo: boolean;
}

export interface Project {
  id: EntityId;
  slug: string;
  name: string;
  category: PropertyCategory;
  status: ProjectStatus;
  location: HyderabadLocation;
  summary: string;
  towerIds: EntityId[];
  listingIds: EntityId[];
  isDemo: boolean;
}

export interface Tower {
  id: EntityId;
  projectId: EntityId;
  name: string;
  totalFloors: number;
  floorIds: EntityId[];
  isDemo: boolean;
}

export interface Floor {
  id: EntityId;
  towerId: EntityId;
  /** Human floor number; use 0 for a ground-level or terrace collection. */
  level: number;
  label: string;
  unitIds: EntityId[];
  isDemo: boolean;
}

export interface Unit {
  id: EntityId;
  projectId: EntityId;
  towerId: EntityId | null;
  floorId: EntityId | null;
  listingId: EntityId | null;
  unitNumber: string;
  areaSqft: number;
  bedrooms: number;
  bathrooms: number;
  priceInr: number;
  status: UnitStatus;
  roomIds: EntityId[];
  isDemo: boolean;
}

export interface Room {
  id: EntityId;
  unitId: EntityId;
  name: string;
  type: RoomType;
  areaSqft: number;
  /** Optional display dimensions, for example `14 ft × 18 ft`. */
  dimensions?: string;
  isDemo: boolean;
}