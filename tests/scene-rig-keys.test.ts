import { describe, expect, it } from "vitest";

import { levels } from "@/lib/render-quality";
import { sceneRigKeys } from "@/lib/scene-keys";

describe("scene rig keys", () => {
  it("gives the two drei children distinct keys", () => {
    for (const night of [false, true]) {
      for (const level of levels) {
        const keys = sceneRigKeys(night, level);
        expect(keys.environment).not.toBe(keys.contactShadows);
        // Regression: both used to be `String(night) + level` → "falseMedium".
        expect(keys.environment).not.toBe(`${String(night)}${level}`);
      }
    }
  });

  it("changes when the day/night rig or the preset changes", () => {
    const day = sceneRigKeys(false, "Medium");
    expect(sceneRigKeys(true, "Medium")).not.toEqual(day);
    expect(sceneRigKeys(false, "High")).not.toEqual(day);
    expect(sceneRigKeys(false, "Medium")).toEqual(day);
  });

  it("is unique across every night/day and quality combination", () => {
    const seen = new Set<string>();
    for (const night of [false, true]) {
      for (const level of levels) {
        const keys = sceneRigKeys(night, level);
        seen.add(keys.environment);
        seen.add(keys.contactShadows);
      }
    }
    expect(seen.size).toBe(levels.length * 2 * 2);
  });
});
