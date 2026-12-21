"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import { AMENITY_IDS } from "@/constants/amenities";
import { SAMPLE_TESTIMONIALS } from "@/data/home-content";
import { demoListings, demoProjects } from "@/data/demo-data";
import { demoInventoryUnits } from "@/data/inventory";
import type {
  AdminPropertyInput,
  AdminProjectInput,
  AdminState,
  AdminTestimonial,
  AdminContent,
} from "@/types/admin";
import type {
  AmenityId,
  InventoryUnit,
} from "@/types";
import type { FloorPlanLayoutId } from "@/types/floor-plan";

const DEFAULT_CONTENT: AdminContent = {
  heroTitle: "Elevate the Way You Live.",
  heroSubtitle:
    "Discover thoughtfully designed homes that redefine modern luxury.",
  announcement:
    "Demonstration website — all properties and contact details are fictional.",
  contactNote:
    "Local demo forms are saved on this device only. No real message is sent.",
};

function createDefaultState(): AdminState {
  return {
    properties: demoListings.map((listing) => ({ ...listing })),
    projects: demoProjects.map((project) => ({ ...project })),
    inventoryUnits: demoInventoryUnits.map((unit) => ({ ...unit })),
    amenities: [...AMENITY_IDS],
    testimonials: SAMPLE_TESTIMONIALS.map((testimonial) => ({
      ...testimonial,
      isPublished: true,
    })),
    content: { ...DEFAULT_CONTENT },
    models: demoListings.map((listing) => ({
      propertyId: listing.id,
      modelUrl: "",
      format: "procedural",
      status: "active",
      updatedAt: new Date().toISOString(),
    })),
    floorPlans: demoListings.map((listing) => ({
      propertyId: listing.id,
      layoutId: "3bhk-signature",
      updatedAt: new Date().toISOString(),
    })),
    images: Object.fromEntries(
      demoListings.map((listing) => [
        listing.id,
        listing.gallery.length > 0 ? listing.gallery : [listing.image],
      ]),
    ),
    version: 1,
  };
}

interface AdminStore extends AdminState {
  resetToSeed: () => void;
  upsertProperty: (input: AdminPropertyInput) => string;
  deleteProperty: (id: string) => void;
  upsertProject: (input: AdminProjectInput) => string;
  deleteProject: (id: string) => void;
  setApartmentStatus: (
    id: string,
    status: InventoryUnit["status"],
  ) => void;
  setAmenities: (amenities: AmenityId[]) => void;
  upsertTestimonial: (testimonial: AdminTestimonial) => void;
  deleteTestimonial: (id: string) => void;
  updateContent: (content: Partial<AdminContent>) => void;
  setPropertyImages: (
    propertyId: string,
    images: { src: string; alt: string }[],
  ) => void;
  setPropertyModel: (
    propertyId: string,
    model: { modelUrl: string; format: "glb" | "gltf" | "procedural"; status: "active" | "draft" },
  ) => void;
  setPropertyFloorPlan: (
    propertyId: string,
    layoutId: FloorPlanLayoutId,
  ) => void;
}

export const useAdminDataStore = create<AdminStore>()(
  persist(
    (set, get) => ({
      ...createDefaultState(),
      resetToSeed: () => set({ ...createDefaultState(), version: Date.now() }),
      upsertProperty: (input) => {
        const id = input.id ?? `listing-admin-${Date.now().toString(36)}`;
        const existing = get().properties.find((item) => item.id === id);
        const property = {
          ...(existing ?? {
            projectId: null,
            unitId: null,
            featured: false,
            amenities: [],
            constructionStatus: "ready-to-move" as const,
            possessionDate: null,
            possessionLabel: "Ready to move",
            isDemo: true,
          }),
          id,
          slug: input.slug,
          title: input.title,
          category: input.category,
          status: input.status,
          priceInr: input.priceInr,
          areaSqft: input.areaSqft,
          bedrooms: input.bedrooms,
          bathrooms: input.bathrooms,
          location: {
            locality: input.locality,
            city: "Hyderabad" as const,
            state: "Telangana" as const,
            country: "India" as const,
            postalCode: input.postalCode,
          },
          summary: input.summary,
          description: input.description,
          image: { src: input.imageSrc, alt: input.imageAlt },
          gallery:
            get().images[id] ??
            existing?.gallery ?? [{ src: input.imageSrc, alt: input.imageAlt }],
          features: existing?.features ?? [],
          amenities: input.amenities ?? existing?.amenities ?? [],
          constructionStatus: input.constructionStatus,
          possessionDate: input.possessionDate ?? null,
          possessionLabel: input.possessionLabel,
          projectId: input.projectId ?? null,
          featured: input.featured ?? false,
          isDemo: true,
        };

        set((state) => {
          const exists = state.properties.some((item) => item.id === id);
          return {
            properties: exists
              ? state.properties.map((item) => (item.id === id ? property : item))
              : [property, ...state.properties],
            images: {
              ...state.images,
              [id]: property.gallery,
            },
            version: state.version + 1,
          };
        });
        return id;
      },
      deleteProperty: (id) =>
        set((state) => ({
          properties: state.properties.filter((item) => item.id !== id),
          models: state.models.filter((item) => item.propertyId !== id),
          floorPlans: state.floorPlans.filter(
            (item) => item.propertyId !== id,
          ),
          images: Object.fromEntries(
            Object.entries(state.images).filter(([key]) => key !== id),
          ),
          version: state.version + 1,
        })),
      upsertProject: (input) => {
        const id = input.id ?? `project-admin-${Date.now().toString(36)}`;
        set((state) => {
          const existing = state.projects.find((item) => item.id === id);
          const project = {
            ...(existing ?? {
              towerIds: [],
              listingIds: [],
              isDemo: true,
            }),
            id,
            slug: input.slug,
            name: input.name,
            category: input.category,
            status: input.status,
            location: {
              locality: input.locality,
              city: "Hyderabad" as const,
              state: "Telangana" as const,
              country: "India" as const,
              postalCode: input.postalCode,
            },
            summary: input.summary,
            image: { src: input.imageSrc, alt: input.imageAlt },
          };
          const exists = state.projects.some((item) => item.id === id);
          return {
            projects: exists
              ? state.projects.map((item) => (item.id === id ? project : item))
              : [project, ...state.projects],
            version: state.version + 1,
          };
        });
        return id;
      },
      deleteProject: (id) =>
        set((state) => ({
          projects: state.projects.filter((item) => item.id !== id),
          version: state.version + 1,
        })),
      setApartmentStatus: (id, status) =>
        set((state) => ({
          inventoryUnits: state.inventoryUnits.map((unit) =>
            unit.id === id ? { ...unit, status } : unit,
          ),
          version: state.version + 1,
        })),
      setAmenities: (amenities) =>
        set((state) => ({ amenities, version: state.version + 1 })),
      upsertTestimonial: (testimonial) =>
        set((state) => {
          const exists = state.testimonials.some(
            (item) => item.id === testimonial.id,
          );
          return {
            testimonials: exists
              ? state.testimonials.map((item) =>
                  item.id === testimonial.id ? testimonial : item,
                )
              : [...state.testimonials, testimonial],
            version: state.version + 1,
          };
        }),
      deleteTestimonial: (id) =>
        set((state) => ({
          testimonials: state.testimonials.filter((item) => item.id !== id),
          version: state.version + 1,
        })),
      updateContent: (content) =>
        set((state) => ({
          content: { ...state.content, ...content },
          version: state.version + 1,
        })),
      setPropertyImages: (propertyId, images) =>
        set((state) => ({
          images: { ...state.images, [propertyId]: images },
          properties: state.properties.map((property) =>
            property.id === propertyId
              ? {
                  ...property,
                  image: images[0] ?? property.image,
                  gallery: images,
                }
              : property,
          ),
          version: state.version + 1,
        })),
      setPropertyModel: (propertyId, model) =>
        set((state) => {
          const exists = state.models.some(
            (item) => item.propertyId === propertyId,
          );
          const entry = {
            propertyId,
            ...model,
            updatedAt: new Date().toISOString(),
          };
          return {
            models: exists
              ? state.models.map((item) =>
                  item.propertyId === propertyId ? entry : item,
                )
              : [...state.models, entry],
            version: state.version + 1,
          };
        }),
      setPropertyFloorPlan: (propertyId, layoutId) =>
        set((state) => {
          const exists = state.floorPlans.some(
            (item) => item.propertyId === propertyId,
          );
          const entry = {
            propertyId,
            layoutId,
            updatedAt: new Date().toISOString(),
          };
          return {
            floorPlans: exists
              ? state.floorPlans.map((item) =>
                  item.propertyId === propertyId ? entry : item,
                )
              : [...state.floorPlans, entry],
            version: state.version + 1,
          };
        }),
    }),
    {
      name: "elevora-admin-data",
      version: 1,
    },
  ),
);

export function usePublicProperties() {
  return useAdminDataStore((state) => state.properties);
}

export function usePublicProjects() {
  return useAdminDataStore((state) => state.projects);
}

export function usePublicInventoryUnits() {
  return useAdminDataStore((state) => state.inventoryUnits);
}

export function usePublicContent() {
  return useAdminDataStore((state) => state.content);
}

export default useAdminDataStore;