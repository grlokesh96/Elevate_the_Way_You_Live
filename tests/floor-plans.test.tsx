import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FloorPlan2D } from "@/components/floor-plans/floor-plan-2d";
import {
  demoFloorPlanLayouts,
  getFloorPlanById,
  resolveFloorPlanIdForInventoryUnit,
  resolveFloorPlanIdForListing,
} from "@/data/floor-plans";
import { getInventoryUnitById } from "@/data/inventory";
import { getListingById } from "@/data/demo-data";
import {
  getRoomFloorGeometry,
  getRoomWallSegments,
} from "@/lib/floor-plan-geometry";
import { resolveFloorPlanContext, getFloorPlanLink } from "@/lib/floor-plan-context";
import {
  buildFloorPlanUrl,
  parseFloorPlanUrl,
} from "@/lib/floor-plan-selection";
import { useFloorPlanStore } from "@/store/use-floor-plan-store";
import {
  getRoomAreaSqft,
  getRoomDimensionLabel,
  type DimensionedFloorPlan,
  type DimensionedRoom,
} from "@/types/floor-plan";

const LAYOUT_CONFIGS = [
  "1bhk-compact",
  "2bhk-classic",
  "3bhk-signature",
  "4bhk-grand",
  "duplex-atelier",
  "penthouse-sky",
] as const;

function overlapArea(a: DimensionedRoom, b: DimensionedRoom): number {
  const width = Math.max(
    0,
    Math.min(a.rect.x + a.rect.width, b.rect.x + b.rect.width) -
      Math.max(a.rect.x, b.rect.x),
  );
  const depth = Math.max(
    0,
    Math.min(a.rect.z + a.rect.depth, b.rect.z + b.rect.depth) -
      Math.max(a.rect.z, b.rect.z),
  );
  return width * depth;
}

function expectValidTiling(plan: DimensionedFloorPlan) {
  const levels = [0, 1].filter((level) =>
    plan.rooms.some((room) => room.level === level),
  );

  for (const level of levels) {
    const rooms = plan.rooms.filter((room) => room.level === level);
    for (const room of rooms) {
      expect(room.rect.x).toBeGreaterThanOrEqual(0);
      expect(room.rect.z).toBeGreaterThanOrEqual(0);
      expect(room.rect.x + room.rect.width).toBeLessThanOrEqual(plan.width);
      expect(room.rect.z + room.rect.depth).toBeLessThanOrEqual(plan.depth);
      expect(getRoomAreaSqft(room)).toBeGreaterThan(0);
      expect(getRoomDimensionLabel(room)).toMatch(/ft/);
    }

    for (let index = 0; index < rooms.length; index += 1) {
      for (let other = index + 1; other < rooms.length; other += 1) {
        expect(overlapArea(rooms[index], rooms[other])).toBe(0);
      }
    }

    const area = rooms.reduce(
      (sum, room) =>
        sum + room.rect.width * room.rect.depth,
      0,
    );
    expect(Math.round(area)).toBe(plan.width * plan.depth);
  }
}

describe("dimensioned floor-plan layouts", () => {
  it("provides 1, 2, 3, 4 BHK, duplex and penthouse layouts", () => {
    expect(demoFloorPlanLayouts).toHaveLength(6);
    for (const id of LAYOUT_CONFIGS) {
      const plan = getFloorPlanById(id);
      expect(plan).toBeDefined();
      expect(plan?.rooms.length).toBeGreaterThan(0);
    }
  });

  it("tiles every layout with non-overlapping, fully covering rooms", () => {
    for (const plan of demoFloorPlanLayouts) {
      expectValidTiling(plan);
    }
  });

  it("derives 2D and 3D geometry from identical foot coordinates", () => {
    for (const plan of demoFloorPlanLayouts) {
      for (const room of plan.rooms) {
        const floor = getRoomFloorGeometry(room);
        expect(floor.size[0]).toBe(room.rect.width);
        expect(floor.size[2]).toBe(room.rect.depth);
        expect(floor.center[0]).toBe(room.rect.x + room.rect.width / 2);
        expect(floor.center[2]).toBe(room.rect.z + room.rect.depth / 2);

        const walls = getRoomWallSegments(room);
        expect(walls).toHaveLength(4);
        expect(walls[0].size[0]).toBe(room.rect.width);
        expect(walls[2].size[2]).toBe(room.rect.depth);
        expect(walls[0].position[2]).toBe(room.rect.z);
        expect(walls[1].position[2]).toBe(room.rect.z + room.rect.depth);
      }
    }
  });

  it("computes carpet and built-up areas from the room rectangles", () => {
    for (const plan of demoFloorPlanLayouts) {
      const carpet = plan.rooms.reduce(
        (sum, room) => sum + getRoomAreaSqft(room),
        0,
      );
      expect(Math.round(carpet)).toBe(Math.round(plan.carpetAreaSqft));
      expect(plan.builtUpAreaSqft).toBe(Math.round(plan.carpetAreaSqft * 1.12));
    }
  });
});

describe("floor-plan unit connections", () => {
  it("connects Sky Gardens unit A-12-03 to its inventory plan", () => {
    const unit = getInventoryUnitById("A-12-03")!;
    const context = resolveFloorPlanContext(unit.id);

    expect(context.source).toBe("inventory");
    expect(context.unitId).toBe("A-12-03");
    expect(context.tower).toBe("A");
    expect(context.floor).toBe(12);
    expect(context.layoutId).toBe(
      resolveFloorPlanIdForInventoryUnit(unit.sequence, unit.configuration),
    );

    const link = getFloorPlanLink({
      unitId: unit.id,
      layoutId: context.layoutId,
      tower: unit.towerCode,
      floor: unit.floorNumber,
    });
    expect(link).toContain("unit=A-12-03");
    expect(link).toContain("tower=A");
    expect(link).toContain("floor=12");
    expect(link).toContain(`layout=${context.layoutId}`);
  });

  it("connects property listings to the correct plan type", () => {
    const apartment = getListingById("listing-aurum-sky-1204")!;
    const penthouse = getListingById("listing-ivory-crest-ph01")!;
    const villa = getListingById("listing-courtyard-villa-07")!;

    expect(resolveFloorPlanContext(apartment.id).layoutId).toBe(
      resolveFloorPlanIdForListing(apartment.bedrooms, apartment.category),
    );
    expect(resolveFloorPlanContext(penthouse.id).layoutId).toBe("penthouse-sky");
    expect(resolveFloorPlanContext(villa.id).layoutId).toBe("4bhk-grand");
  });

  it("round-trips view, furnishing, room, zoom and unit through the URL", () => {
    const url = buildFloorPlanUrl("/floor-plans", {
      layoutId: "duplex-atelier",
      view: "3d",
      furnishing: "unfurnished",
      selectedRoomId: "bedroom-2",
      level: 1,
      zoom: 1.75,
      unitId: "A-12-03",
      tower: "A",
      floor: 12,
    });
    const parsed = parseFloorPlanUrl(new URLSearchParams(url.split("?")[1]));

    expect(parsed).toEqual({
      layoutId: "duplex-atelier",
      view: "3d",
      furnishing: "unfurnished",
      selectedRoomId: "bedroom-2",
      level: 1,
      zoom: 1.75,
      unitId: "A-12-03",
      tower: "A",
      floor: 12,
    });
  });
});

describe("floor-plan selection state", () => {
  beforeEach(() => {
    useFloorPlanStore.setState({
      layoutId: "3bhk-signature",
      view: "2d",
      furnishing: "furnished",
      selectedRoomId: null,
      level: 0,
      zoom: 1,
      panX: 0,
      panY: 0,
      unitId: null,
      tower: null,
      floor: null,
      hydrated: true,
    });
  });

  it("keeps the same room and dimensions when switching views and furnishing", () => {
    const store = useFloorPlanStore.getState();
    store.selectRoom("bedroom-2");
    const before = useFloorPlanStore.getState().selectedRoomId;
    const room = getFloorPlanById("3bhk-signature")!.rooms.find(
      (item) => item.id === before,
    )!;

    store.setView("3d");
    store.toggleFurnishing();
    const after = useFloorPlanStore.getState();

    expect(after.view).toBe("3d");
    expect(after.furnishing).toBe("unfurnished");
    expect(after.selectedRoomId).toBe("bedroom-2");
    expect(getRoomDimensionLabel(room)).toBe(
      getRoomDimensionLabel(
        getFloorPlanById("3bhk-signature")!.rooms.find(
          (item) => item.id === after.selectedRoomId,
        )!,
      ),
    );
  });

  it("supports zoom within safe bounds", () => {
    const store = useFloorPlanStore.getState();
    for (let index = 0; index < 12; index += 1) store.zoomIn();
    expect(useFloorPlanStore.getState().zoom).toBe(3);
    for (let index = 0; index < 12; index += 1) store.zoomOut();
    expect(useFloorPlanStore.getState().zoom).toBe(1);
    store.setZoom(1.5);
    expect(useFloorPlanStore.getState().zoom).toBe(1.5);
    store.resetView();
    expect(useFloorPlanStore.getState().zoom).toBe(1);
  });
});

describe("2D floor-plan interaction", () => {
  it("renders every layout and selects a bedroom with the keyboard", async () => {
    const user = userEvent.setup();

    for (const plan of demoFloorPlanLayouts) {
      const onSelect = vi.fn();
      const { unmount } = render(
        <FloorPlan2D
          plan={plan}
          selectedRoomId={null}
          level={0}
          furnishing="furnished"
          zoom={1}
          panX={0}
          panY={0}
          onSelectRoom={onSelect}
          onZoomIn={() => {}}
          onZoomOut={() => {}}
          onReset={() => {}}
          onPan={() => {}}
        />,
      );

      const bedroom = plan.rooms.find(
        (room) => room.level === 0 && room.type === "bedroom",
      )!;
      const roomButton = screen.getByRole("button", {
        name: new RegExp(bedroom.name, "i"),
      });
      roomButton.focus();
      expect(roomButton).toHaveFocus();
      await user.keyboard("{Enter}");
      expect(onSelect).toHaveBeenCalledWith(bedroom.id);
      unmount();
    }
  });

  it("keeps the selected room visible after toggling furnishing", async () => {
    const user = userEvent.setup();
    const plan = getFloorPlanById("3bhk-signature")!;
    const onSelect = vi.fn();
    const { rerender } = render(
      <FloorPlan2D
        plan={plan}
        selectedRoomId="bedroom-2"
        level={0}
        furnishing="furnished"
        zoom={1}
        panX={0}
        panY={0}
        onSelectRoom={onSelect}
        onZoomIn={() => {}}
        onZoomOut={() => {}}
        onReset={() => {}}
        onPan={() => {}}
      />,
    );

    const bedroom = plan.rooms.find((room) => room.id === "bedroom-2")!;
    const selected = screen.getByRole("button", {
      name: new RegExp(`${bedroom.name}.*selected`, "i"),
    });
    expect(selected).toHaveAttribute("aria-pressed", "true");
    expect(selected).toHaveTextContent(getRoomDimensionLabel(bedroom));
    expect(selected).toHaveTextContent(String(getRoomAreaSqft(bedroom)));

    rerender(
      <FloorPlan2D
        plan={plan}
        selectedRoomId="bedroom-2"
        level={0}
        furnishing="unfurnished"
        zoom={1}
        panX={0}
        panY={0}
        onSelectRoom={onSelect}
        onZoomIn={() => {}}
        onZoomOut={() => {}}
        onReset={() => {}}
        onPan={() => {}}
      />,
    );

    const after = screen.getByRole("button", {
      name: new RegExp(`${bedroom.name}.*selected`, "i"),
    });
    expect(after).toHaveTextContent(getRoomDimensionLabel(bedroom));
    await user.click(after);
    expect(onSelect).toHaveBeenCalledWith("bedroom-2");
  });
});