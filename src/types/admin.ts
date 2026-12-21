import type {
  Listing,
  ListingImage,
  Project,
  PropertyCategory,
  ProjectStatus,
} from "./property";
import type {
  FloorPlanLayoutId,
} from "./floor-plan";
import type { AmenityId, InventoryUnit } from "./property";

export type AdminContentKey =
  | "heroTitle"
  | "heroSubtitle"
  | "announcement"
  | "contactNote";

export interface AdminContent {
  heroTitle: string;
  heroSubtitle: string;
  announcement: string;
  contactNote: string;
}

export interface AdminPropertyModel {
  propertyId: string;
  modelUrl: string;
  format: "glb" | "gltf" | "procedural";
  status: "active" | "draft";
  updatedAt: string;
}

export interface AdminPropertyFloorPlan {
  propertyId: string;
  layoutId: FloorPlanLayoutId;
  updatedAt: string;
}

export interface AdminTestimonial {
  id: string;
  quote: string;
  name: string;
  context: string;
  isPublished: boolean;
}

export interface AdminState {
  properties: Listing[];
  projects: Project[];
  inventoryUnits: InventoryUnit[];
  amenities: AmenityId[];
  testimonials: AdminTestimonial[];
  content: AdminContent;
  models: AdminPropertyModel[];
  floorPlans: AdminPropertyFloorPlan[];
  images: Record<string, ListingImage[]>;
  version: number;
}

export interface AdminPropertyInput {
  id?: string;
  slug: string;
  title: string;
  category: PropertyCategory;
  status: Listing["status"];
  priceInr: number;
  areaSqft: number;
  bedrooms: number | null;
  bathrooms: number | null;
  locality: string;
  postalCode?: string;
  summary: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  projectId?: string | null;
  featured?: boolean;
  constructionStatus: ProjectStatus;
  possessionLabel: string;
  possessionDate?: string | null;
  amenities?: AmenityId[];
}

export interface AdminProjectInput {
  id?: string;
  slug: string;
  name: string;
  category: PropertyCategory;
  status: ProjectStatus;
  locality: string;
  postalCode?: string;
  summary: string;
  imageSrc: string;
  imageAlt: string;
}
