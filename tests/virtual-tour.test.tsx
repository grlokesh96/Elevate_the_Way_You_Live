import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  FLOORING_OPTIONS,
  FURNITURE_STYLES,
  LIGHTING_MODES,
  WALL_COLORS,
} from "@/constants/virtual-tour";
import { getFloorPlanById } from "@/data/floor-plans";
import { getListingById } from "@/data/demo-data";
import { getInventoryUnitById } from "@/data/inventory";
import { resolveFloorPlanContext } from "@/lib/floor-plan-context";
import {
  getAdjacentTourRooms,
  getCustomizationEstimate,
  getTourHotspots,
  getTourRoomLabel,
  getTourRooms,
} from "@/lib/virtual-tour-rooms";
import { getVirtualTourLink } from "@/lib/virtual-tour-links";
import {
  createDefaultPreferences,
  getTourPreferenceKey,
  useVirtualTourStore,
} from "@/store/use-virtual-tour-store";

vi.mock("@/components/3d/webgl", () => ({
  detectWebGL: () => true,
}));

vi.mock("next/dynamic", () => ({
  default: () =>
    function MockTourScene(props: {
      room?: { id: string };
      preferences?: { lighting: string; wallColor: string; flooring: string };
    }) {
      return (
        <div
          data-testid="tour-scene"
          data-room={props.room?.id}
          data-lighting={props.preferences?.lighting}
          data-wall={props.preferences?.wallColor}
          data-flooring={props.preferences?.flooring}
        />
      );
    },
}));

import { VirtualTourExperience } from "@/components/virtual-tour/virtual-tour-experience";

const PROPERTY_A = "A-12-03";
const PROPERTY_B = "listing-aurum-sky-1204";

function resetTourStore() {
  useVirtualTourStore.setState({
    records: {},
    currentKey: getTourPreferenceKey("standalone", "3bhk-signature"),
    comparisonMode: "single",
  });
}

describe("procedural tour room graph", () => {
  it("provides room navigation and hotspots for every layout", () => {
    for (const plan of [
      getFloorPlanById("1bhk-compact")!,
      getFloorPlanById("2bhk-classic")!,
      getFloorPlanById("3bhk-signature")!,
      getFloorPlanById("4bhk-grand")!,
      getFloorPlanById("duplex-atelier")!,
      getFloorPlanById("penthouse-sky")!,
    ]) {
      const rooms = getTourRooms(plan);
      expect(rooms.length).toBeGreaterThan(3);
      expect(rooms[0].id).toBe("foyer");

      for (const room of rooms) {
        const hotspots = getTourHotspots(plan, room.id);
        expect(hotspots.length).toBeGreaterThan(0);
        for (const hotspot of hotspots) {
          expect(hotspot.position.every(Number.isFinite)).toBe(true);
          expect(hotspot.label.length).toBeGreaterThan(0);
        }

        const { previous, next } = getAdjacentTourRooms(plan, room.id);
        expect(previous).toBeDefined();
        expect(next).toBeDefined();
      }
    }
  });

  it("includes the required interior room types across the collection", () => {
    const signature = getFloorPlanById("3bhk-signature")!;
    const labels = getTourRooms(signature).map(getTourRoomLabel);

    expect(labels).toContain("Entrance");
    expect(labels).toContain("Living Room");
    expect(labels).toContain("Modular Kitchen");
    expect(labels).toContain("Master Bedroom");
    expect(labels).toContain("Guest Bedroom");
    expect(labels).toContain("Children's Bedroom");
    expect(labels).toContain("Balcony");
    expect(labels).toContain("Utility Area");
    expect(labels.some((label) => label.startsWith("Bathroom"))).toBe(true);

    const duplex = getFloorPlanById("duplex-atelier")!;
    expect(getTourRooms(duplex).map(getTourRoomLabel)).toContain(
      "Dining Area",
    );
  });
});

describe("customization estimates", () => {
  it("updates illustrative costs with flooring, lighting and wall choices", () => {
    const plan = getFloorPlanById("3bhk-signature")!;
    const base = createDefaultPreferences(PROPERTY_A, plan.id);
    const baseEstimate = getCustomizationEstimate(plan, base);
    expect(baseEstimate.isIllustrative).toBe(true);
    expect(baseEstimate.totalInr).toBeGreaterThan(0);
    expect(baseEstimate.lines.map((line) => line.id)).toEqual([
      "wall",
      "flooring",
      "furniture",
      "lighting",
    ]);

    const custom = {
      ...base,
      wallColor: "olive-green" as const,
      flooring: "wooden-flooring" as const,
      furnitureStyle: "luxury" as const,
      lighting: "night" as const,
    };
    const customEstimate = getCustomizationEstimate(plan, custom);

    expect(customEstimate.totalInr).toBeGreaterThan(baseEstimate.totalInr);
    expect(
      customEstimate.lines.find((line) => line.id === "flooring")?.amountInr,
    ).toBe(Math.round(plan.carpetAreaSqft * FLOORING_OPTIONS["wooden-flooring"].rateSqft));
    expect(
      customEstimate.lines.find((line) => line.id === "wall")?.amountInr,
    ).toBe(Math.round(plan.carpetAreaSqft * 2.4 * WALL_COLORS["olive-green"].rateSqft));
    expect(FURNITURE_STYLES.luxury.rateSqft).toBeGreaterThan(
      FURNITURE_STYLES.modern.rateSqft,
    );
    expect(LIGHTING_MODES.night.rateSqft).toBeGreaterThan(
      LIGHTING_MODES.morning.rateSqft,
    );
  });
});

describe("per-property and per-layout preferences", () => {
  beforeEach(() => {
    resetTourStore();
    window.localStorage.clear();
  });

  it("keeps another property unaffected and saves/reloads locally", () => {
    const store = useVirtualTourStore.getState();
    act(() => {
      store.initialize(PROPERTY_A, "3bhk-signature");
      store.initialize(PROPERTY_B, "3bhk-signature");
      store.updatePreference(PROPERTY_A, "3bhk-signature", {
        wallColor: "olive-green",
        flooring: "wooden-flooring",
        lighting: "night",
      });
      store.savePreferences(PROPERTY_A, "3bhk-signature");
    });

    const state = useVirtualTourStore.getState();
    const a = state.getPreferences(PROPERTY_A, "3bhk-signature");
    const b = state.getPreferences(PROPERTY_B, "3bhk-signature");

    expect(a.wallColor).toBe("olive-green");
    expect(a.flooring).toBe("wooden-flooring");
    expect(a.lighting).toBe("night");
    expect(a.savedAt).not.toBeNull();
    expect(b.wallColor).toBe("ivory");
    expect(b.flooring).toBe("italian-marble");

    const stored = window.localStorage.getItem(
      "elevora-virtual-tour-preferences",
    );
    expect(stored).toContain(PROPERTY_A);
    expect(stored).toContain("olive-green");

    act(() => {
      useVirtualTourStore.getState().resetPreferences(
        PROPERTY_A,
        "3bhk-signature",
      );
    });
    const resetA = useVirtualTourStore
      .getState()
      .getPreferences(PROPERTY_A, "3bhk-signature");
    expect(resetA.wallColor).toBe("ivory");
    expect(resetA.flooring).toBe("italian-marble");
    expect(resetA.savedAt).toBeNull();
    expect(
      useVirtualTourStore
        .getState()
        .getPreferences(PROPERTY_B, "3bhk-signature").wallColor,
    ).toBe("ivory");
  });

  it("stores preferences separately for each layout", () => {
    const store = useVirtualTourStore.getState();
    act(() => {
      store.initialize(PROPERTY_A, "3bhk-signature");
      store.updatePreference(PROPERTY_A, "3bhk-signature", {
        flooring: "granite",
      });
      store.initialize(PROPERTY_A, "duplex-atelier");
      store.updatePreference(PROPERTY_A, "duplex-atelier", {
        flooring: "ceramic-tiles",
      });
    });

    expect(
      useVirtualTourStore
        .getState()
        .getPreferences(PROPERTY_A, "3bhk-signature").flooring,
    ).toBe("granite");
    expect(
      useVirtualTourStore
        .getState()
        .getPreferences(PROPERTY_A, "duplex-atelier").flooring,
    ).toBe("ceramic-tiles");
  });
});

describe("virtual tour links", () => {
  it("connects explorer units and property listings to the right layout", () => {
    const unit = getInventoryUnitById(PROPERTY_A)!;
    const unitContext = resolveFloorPlanContext(unit.id);
    const unitLink = getVirtualTourLink({
      unitId: unit.id,
      layoutId: unitContext.layoutId,
      tower: unit.towerCode,
      floor: unit.floorNumber,
    });

    expect(unitLink).toContain("unit=A-12-03");
    expect(unitLink).toContain("tower=A");
    expect(unitLink).toContain("floor=12");
    expect(unitLink).toContain(`layout=${unitContext.layoutId}`);

    const listing = getListingById(PROPERTY_B)!;
    const listingContext = resolveFloorPlanContext(listing.id);
    const listingLink = getVirtualTourLink({
      unitId: listing.id,
      layoutId: listingContext.layoutId,
    });
    expect(listingLink).toContain(listing.id);
    expect(listingLink).toContain(`layout=${listingContext.layoutId}`);
  });
});

describe("virtual tour experience", () => {
  beforeEach(() => {
    resetTourStore();
    window.localStorage.clear();
  });

  it("walks from living room to balcony and back, customizes, compares, saves and resets", async () => {
    const user = userEvent.setup();
    const context = resolveFloorPlanContext(PROPERTY_A, "3bhk-signature");
    render(
      <VirtualTourExperience
        initialContext={context}
        initialRoomId="living"
      />,
    );

    const scene = screen.getByTestId("tour-scene");
    expect(scene).toHaveAttribute("data-room", "living");

    const roomMenu = screen.getByTestId("room-selection-menu");
    await user.click(within(roomMenu).getByRole("button", { name: /Balcony/i }));
    expect(screen.getByTestId("tour-scene")).toHaveAttribute(
      "data-room",
      "balcony",
    );

    await user.click(
      within(roomMenu).getByRole("button", { name: /Living Room/i }),
    );
    expect(screen.getByTestId("tour-scene")).toHaveAttribute(
      "data-room",
      "living",
    );

    await user.click(
      screen.getByRole("button", { name: /Wooden Flooring/i }),
    );
    await user.click(screen.getByRole("button", { name: /Sunset/i }));
    await user.click(
      screen.getByRole("button", { name: /Olive Green wall colour/i }),
    );
    await user.click(screen.getByRole("button", { name: /Luxury/i }));

    const customized = screen.getByTestId("tour-scene");
    expect(customized).toHaveAttribute("data-flooring", "wooden-flooring");
    expect(customized).toHaveAttribute("data-lighting", "sunset");
    expect(customized).toHaveAttribute("data-wall", "olive-green");

    await user.click(
      screen.getByRole("button", { name: /before.*after comparison/i }),
    );
    expect(screen.getAllByTestId("tour-scene")).toHaveLength(2);

    await user.click(
      screen.getByRole("button", { name: /Save preferences/i }),
    );
    expect(screen.getByRole("status")).toHaveTextContent(/Saved locally/i);

    const saved = useVirtualTourStore
      .getState()
      .getPreferences(PROPERTY_A, "3bhk-signature");
    expect(saved.flooring).toBe("wooden-flooring");
    expect(saved.lighting).toBe("sunset");
    expect(saved.wallColor).toBe("olive-green");
    expect(saved.savedAt).not.toBeNull();

    await user.click(
      screen.getByRole("button", { name: /Reset customization/i }),
    );
    const reset = useVirtualTourStore
      .getState()
      .getPreferences(PROPERTY_A, "3bhk-signature");
    expect(reset.flooring).toBe("italian-marble");
    expect(reset.wallColor).toBe("ivory");
    expect(reset.lighting).toBe("morning");
    expect(screen.getAllByTestId("tour-scene")).toHaveLength(1);
  });
});