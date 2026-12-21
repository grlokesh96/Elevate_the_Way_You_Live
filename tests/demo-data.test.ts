import { describe, expect, it } from "vitest";

import { PROPERTY_CATEGORIES, PROPERTY_CATEGORY_LABELS } from "@/constants/site";
import {
  demoFloors,
  demoListings,
  demoProjects,
  demoRooms,
  demoTowers,
  demoUnits,
} from "@/data";

const ids = (records: { id: string }[]) =>
  new Set(records.map((record) => record.id));

describe("demo data integrity", () => {
  it("marks every record as fictional and uses unique stable IDs", () => {
    const collections = [
      demoListings,
      demoProjects,
      demoTowers,
      demoFloors,
      demoUnits,
      demoRooms,
    ];

    for (const collection of collections) {
      expect(collection.every((record) => record.isDemo)).toBe(true);
      expect(ids(collection).size).toBe(collection.length);
      for (const record of collection) {
        expect(record.id).toMatch(/^[a-z]+(?:-[a-z0-9]+)+$/);
      }
    }
  });

  it("keeps listing, project and unit references bidirectional", () => {
    const projectIds = ids(demoProjects);
    const unitIds = ids(demoUnits);

    for (const listing of demoListings) {
      expect(listing.projectId).not.toBeNull();
      expect(projectIds.has(listing.projectId!)).toBe(true);

      const project = demoProjects.find(
        (candidate) => candidate.id === listing.projectId,
      );
      expect(project?.listingIds).toContain(listing.id);

      if (listing.unitId) {
        const unit = demoUnits.find(
          (candidate) => candidate.id === listing.unitId,
        );
        expect(unitIds.has(listing.unitId)).toBe(true);
        expect(unit?.listingId).toBe(listing.id);
        expect(unit?.projectId).toBe(listing.projectId);
      }
    }
  });

  it("keeps tower and floor relationships consistent", () => {
    const towerIds = ids(demoTowers);
    const floorIds = ids(demoFloors);

    for (const tower of demoTowers) {
      const project = demoProjects.find(
        (candidate) => candidate.id === tower.projectId,
      );
      expect(project?.towerIds).toContain(tower.id);

      for (const floorId of tower.floorIds) {
        const floor = demoFloors.find((candidate) => candidate.id === floorId);
        expect(floor?.towerId).toBe(tower.id);
      }
    }

    for (const floor of demoFloors) {
      expect(towerIds.has(floor.towerId)).toBe(true);
      for (const unitId of floor.unitIds) {
        const unit = demoUnits.find((candidate) => candidate.id === unitId);
        expect(unit?.floorId).toBe(floor.id);
        expect(floorIds.has(unit?.floorId ?? "")).toBe(true);
      }
    }
  });

  it("keeps room ownership and unit room references consistent", () => {
    const roomIds = ids(demoRooms);
    const unitIds = ids(demoUnits);

    for (const unit of demoUnits) {
      for (const roomId of unit.roomIds) {
        const room = demoRooms.find((candidate) => candidate.id === roomId);
        expect(room?.unitId).toBe(unit.id);
      }
    }

    for (const room of demoRooms) {
      expect(unitIds.has(room.unitId)).toBe(true);
      expect(room.areaSqft).toBeGreaterThan(0);
      expect(roomIds.has(room.id)).toBe(true);
    }
  });

  it("uses realistic INR prices, square-foot areas and Hyderabad locations", () => {
    for (const listing of demoListings) {
      expect(Number.isInteger(listing.priceInr)).toBe(true);
      expect(listing.priceInr).toBeGreaterThan(1_000_000);
      expect(listing.areaSqft).toBeGreaterThan(500);
      expect(listing.location.city).toBe("Hyderabad");
      expect(listing.location.state).toBe("Telangana");
      expect(listing.location.country).toBe("India");
      expect(listing.image.src.startsWith("/images/")).toBe(true);
      expect(listing.image.alt.length).toBeGreaterThan(20);
      expect(PROPERTY_CATEGORIES).toContain(listing.category);
      expect(PROPERTY_CATEGORY_LABELS[listing.category]).toBeTruthy();
    }
  });
});