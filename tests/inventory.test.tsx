import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { ExplorerUnitPanel } from "@/components/explorer/explorer-unit-panel";
import {
  AVAILABILITY_LABELS,
  INVENTORY_FLOOR_COUNT,
  INVENTORY_TOWERS,
  INVENTORY_UNITS_PER_FLOOR,
  canScheduleVisit,
  demoInventoryUnits,
  getDeterministicAvailability,
  getInventoryAvailabilityCounts,
  getInventoryRooms,
  getInventoryUnitById,
  getInventoryUnitsForFloor,
  getInventoryUnitsForTower,
} from "@/data/inventory";
import { getCameraPose } from "@/lib/camera-presets";
import {
  buildExplorerUrl,
  DEFAULT_EXPLORER_SELECTION,
  getExplorerSelectionLabel,
  isFloorVisible,
  isUnitHighlighted,
  parseExplorerSelection,
  selectionToSearchParams,
} from "@/lib/explorer-selection";
import { useExplorerStore } from "@/store/use-explorer-store";

function resetExplorerStore() {
  useExplorerStore.setState({
    selection: DEFAULT_EXPLORER_SELECTION,
    hydrated: false,
    night: false,
    autoRotate: true,
    cameraView: "perspective",
    cameraResetToken: 0,
  });
}

describe("deterministic 240-home inventory", () => {
  it("contains exactly 240 unique units, 80 per tower", () => {
    expect(demoInventoryUnits).toHaveLength(240);
    expect(new Set(demoInventoryUnits.map((unit) => unit.id)).size).toBe(240);

    for (const tower of INVENTORY_TOWERS) {
      expect(getInventoryUnitsForTower(tower.code)).toHaveLength(80);
      expect(tower.totalFloors).toBe(20);
      expect(tower.unitsPerFloor).toBe(4);
    }

    expect(INVENTORY_TOWERS).toHaveLength(3);
    expect(INVENTORY_FLOOR_COUNT).toBe(20);
    expect(INVENTORY_UNITS_PER_FLOOR).toBe(4);
  });

  it("uses deterministic IDs such as A-12-03 and four units per floor", () => {
    const unit = getInventoryUnitById("A-12-03");
    expect(unit).toBeDefined();
    expect(unit?.towerCode).toBe("A");
    expect(unit?.floorNumber).toBe(12);
    expect(unit?.sequence).toBe(3);
    expect(unit?.status).toBe("available");

    const floorUnits = getInventoryUnitsForFloor("A", 12);
    expect(floorUnits.map((item) => item.id)).toEqual([
      "A-12-01",
      "A-12-02",
      "A-12-03",
      "A-12-04",
    ]);

    for (const item of floorUnits) {
      expect(item.id).toMatch(/^[ABC]-\d{2}-\d{2}$/);
      expect(item.roomIds.length).toBeGreaterThan(0);
      expect(getInventoryRooms(item.id)).toHaveLength(item.roomIds.length);
    }
  });

  it("keeps availability and prices stable across repeated reads", () => {
    for (const unit of demoInventoryUnits) {
      expect(getDeterministicAvailability(unit.id)).toBe(unit.status);
      expect(getInventoryUnitById(unit.id)?.priceInr).toBe(unit.priceInr);
      expect(unit.priceInr).toBeGreaterThan(0);
      expect(unit.carpetAreaSqft).toBeGreaterThan(0);
      expect(unit.builtUpAreaSqft).toBeGreaterThan(unit.carpetAreaSqft);
    }

    const counts = getInventoryAvailabilityCounts(demoInventoryUnits);
    expect(
      counts.available + counts.sold + counts.reserved + counts.unavailable,
    ).toBe(240);
  });
});

describe("shared explorer selection", () => {
  beforeEach(() => {
    resetExplorerStore();
  });

  it("selects A-12-03 consistently in the store, URL and highlight helper", () => {
    useExplorerStore.getState().setUnit("A-12-03");
    const selection = useExplorerStore.getState().selection;

    expect(selection).toEqual({
      tower: "A",
      floor: 12,
      unitId: "A-12-03",
      isolatedFloor: null,
    });
    expect(isUnitHighlighted("A-12-03", selection)).toBe(true);
    expect(isUnitHighlighted("A-12-02", selection)).toBe(false);
    expect(getExplorerSelectionLabel(selection)).toContain("A-12-03");

    const url = buildExplorerUrl("/explore-3d", selection);
    const restored = parseExplorerSelection(
      new URLSearchParams(url.split("?")[1]),
    );
    expect(restored).toEqual(selection);
    expect(selectionToSearchParams(selection).get("unit")).toBe("A-12-03");
  });

  it("restores tower, floor and isolation from the URL", () => {
    const selection = parseExplorerSelection(
      new URLSearchParams("tower=C&floor=8&unit=C-08-02&isolate=8"),
    );
    expect(selection.tower).toBe("C");
    expect(selection.floor).toBe(8);
    expect(selection.unitId).toBe("C-08-02");
    expect(selection.isolatedFloor).toBe(8);
    expect(isFloorVisible("C", 8, selection)).toBe(true);
    expect(isFloorVisible("C", 9, selection)).toBe(false);
    expect(isFloorVisible("A", 8, selection)).toBe(false);
  });

  it("resets the camera and restores the perspective preset", () => {
    useExplorerStore.getState().setCameraView("top");
    const before = useExplorerStore.getState().cameraResetToken;
    useExplorerStore.getState().resetCamera();
    const after = useExplorerStore.getState();

    expect(after.cameraView).toBe("perspective");
    expect(after.cameraResetToken).toBe(before + 1);
    expect(getCameraPose("top", "A").position[1]).toBeGreaterThan(
      getCameraPose("perspective", "A").position[1],
    );
    expect(getCameraPose("front", "A").position).not.toEqual(
      getCameraPose("side", "A").position,
    );
  });

  it("does not allow sold units to be reserved", () => {
    const sold = demoInventoryUnits.find((unit) => unit.status === "sold");
    expect(sold).toBeDefined();
    expect(canScheduleVisit(sold!)).toBe(false);

    const available = getInventoryUnitById("A-12-03")!;
    expect(canScheduleVisit(available)).toBe(true);
  });
});

describe("selected apartment panel", () => {
  it("shows A-12-03 details that agree with the inventory and 3D selection", () => {
    const unit = getInventoryUnitById("A-12-03")!;
    useExplorerStore.setState({
      selection: {
        tower: "A",
        floor: 12,
        unitId: "A-12-03",
        isolatedFloor: null,
      },
    });

    render(<ExplorerUnitPanel unit={unit} onScheduleVisit={() => {}} />);

    expect(screen.getByText("Unit A-12-03")).toBeInTheDocument();
    expect(screen.getByText("Tower A · Aurelia · Floor 12")).toBeInTheDocument();
    expect(screen.getByText(unit.configuration)).toBeInTheDocument();
    expect(screen.getByText(unit.facing)).toBeInTheDocument();
    expect(screen.getByText(/Carpet area/i)).toBeInTheDocument();
    expect(screen.getByText(/Built-up area/i)).toBeInTheDocument();
    expect(screen.getByText(AVAILABILITY_LABELS.available)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Schedule Visit" }),
    ).toBeEnabled();
    expect(
      isUnitHighlighted(unit.id, useExplorerStore.getState().selection),
    ).toBe(true);
  });

  it("disables the reservation action for a sold apartment", () => {
    const sold = demoInventoryUnits.find((unit) => unit.status === "sold")!;
    render(<ExplorerUnitPanel unit={sold} onScheduleVisit={() => {}} />);

    const button = screen.getByRole("button", {
      name: `${AVAILABILITY_LABELS.sold} — cannot reserve`,
    });
    expect(button).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent(
      /sold residences cannot be reserved/i,
    );
  });
});