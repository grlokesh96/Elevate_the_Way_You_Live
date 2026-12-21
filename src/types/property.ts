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

export type UnitStatus = "available" | "reserved" | "sold" | "unavailable";

export type TowerCode = "A" | "B" | "C";

export type FacingDirection =
  | "East"
  | "West"
  | "North"
  | "South"
  | "North-East"
  | "North-West"
  | "South-East"
  | "South-West";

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

export type AmenityId =
  | "swimming-pool"
  | "clubhouse"
  | "gymnasium"
  | "childrens-play-area"
  | "jogging-track"
  | "indoor-games"
  | "sports-facilities"
  | "rooftop-garden"
  | "ev-charging"
  | "parking"
  | "landscaped-gardens"
  | "security";

export interface Coordinates {
  /** Fictional map position used for demonstration markers. */
  lat: number;
  lng: number;
}

export interface HyderabadLocation {
  /** Neighbourhood or micro-market, for example Gachibowli. */
  locality: string;
  city: "Hyderabad";
  state: "Telangana";
  country: "India";
  postalCode?: string;
  /** Optional demo position for map markers. */
  coordinates?: Coordinates;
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
  /** Primary cover image. */
  image: ListingImage;
  /** Ordered gallery used by property cards and the preview dialog. */
  gallery: ListingImage[];
  features: string[];
  amenities: AmenityId[];
  constructionStatus: ProjectStatus;
  /** ISO date (YYYY-MM-DD) for under-construction homes; null when ready. */
  possessionDate: string | null;
  /** Human-friendly possession label for cards and filters. */
  possessionLabel: string;
  projectId: EntityId | null;
  unitId: EntityId | null;
  featured: boolean;
  /** True for every demo record: all data is fictional. */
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
  image: ListingImage;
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

export interface InventoryTower {
  id: EntityId;
  projectId: EntityId;
  code: TowerCode;
  name: string;
  totalFloors: number;
  unitsPerFloor: number;
  /** Display order in the 3D masterplan. */
  position: [number, number];
  isDemo: boolean;
}

/**
 * A deterministic apartment in the Phase 03 inventory.
 *
 * Extends the shared Unit shape so the existing floor-plan and interior
 * dialogs can be reused without duplicating business logic.
 */
export interface InventoryUnit extends Unit {
  /** Stable human-readable ID, for example `A-12-03`. */
  id: EntityId;
  towerCode: TowerCode;
  floorNumber: number;
  /** 1–4 within the floor. */
  sequence: number;
  configuration: string;
  carpetAreaSqft: number;
  builtUpAreaSqft: number;
  facing: FacingDirection;
  interiorImage: ListingImage;
}

export interface PropertySpecification {
  group: string;
  label: string;
  value: string;
}

export interface PaymentMilestone {
  id: string;
  label: string;
  /** Percentage of the indicative price. */
  percentage: number;
  note: string;
}

export interface NearbyLandmark {
  id: string;
  name: string;
  category: "school" | "hospital" | "metro" | "it-park" | "mall" | "airport" | "highway";
  distanceKm: number;
  travelTime: string;
}

export interface ConstructionStage {
  id: string;
  label: string;
  percentage: number;
  status: "complete" | "in-progress" | "upcoming";
  date: string;
}

export interface DemonstrationAgent {
  id: string;
  name: string;
  role: string;
  phone: string;
  email: string;
  languages: string[];
  /** Always true. Displayed prominently wherever the agent is shown. */
  isFictional: boolean;
}

export interface ListingDetail {
  listingId: EntityId;
  /** ISO date used by the Newest sort. */
  publishedAt: string;
  updatedAt: string;
  /** Local, generated PDF path under /brochures. */
  brochureFile: string;
  /** Local, generated SVG master plan under /floor-plans. */
  masterPlanFile: string;
  /** Whether the procedural 3D preview is available for this listing. */
  supports3d: boolean;
  /** Indicative construction completion for the progress display. */
  constructionProgress: number;
  constructionStages: ConstructionStage[];
  specifications: PropertySpecification[];
  landmarks: NearbyLandmark[];
  paymentPlan: PaymentMilestone[];
  agent: DemonstrationAgent;
}

export interface LocalSaveReceipt {
  reference: string;
  /** Optional account owner. Guest receipts remain without an owner. */
  userId?: string;
  kind: "enquiry" | "visit" | "newsletter";
  name: string;
  email: string;
  summary: string;
  savedAt: string;
}