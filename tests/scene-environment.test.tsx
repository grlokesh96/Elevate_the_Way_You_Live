import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Regression for the "Encountered two children with the same key, `falseMedium`"
 * console error: `Environment` and `ContactShadows` were siblings sharing one
 * key expression, so React saw the same key twice and warned on every render.
 *
 * The scene itself needs WebGL, but React validates keys before any of that, so
 * drei is mocked out and the element tree is rendered in jsdom.
 */
vi.mock("@react-three/drei", () => ({
  ContactShadows: () => null,
  Environment: () => null,
  Lightformer: () => null,
  MeshReflectorMaterial: () => null,
  Sky: () => null,
  Stars: () => null,
}));

vi.mock("@/components/3d/adaptive-canvas", () => ({
  useQuality: () => "Medium",
}));

import { SceneEnvironment } from "@/components/3d/scene-environment";

let errorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  errorSpy.mockRestore();
});

function duplicateKeyWarnings(): string[] {
  const calls = errorSpy.mock.calls as unknown as unknown[][];
  return calls
    .map((call) => call.map(String).join(" "))
    .filter((message) => message.includes("same key"));
}

describe("SceneEnvironment keys", () => {
  it("renders day and night rigs without duplicate-key warnings", () => {
    render(<SceneEnvironment night={false} />);
    expect(duplicateKeyWarnings()).toEqual([]);

    render(<SceneEnvironment night={true} />);
    expect(duplicateKeyWarnings()).toEqual([]);
  });

  it("keeps keys unique when the same rig renders twice side by side", () => {
    render(
      <div>
        <SceneEnvironment night={false} />
        <SceneEnvironment night={false} />
      </div>,
    );
    // Two separate parents: identical keys in different parents are fine, and
    // nothing may be flagged.
    expect(duplicateKeyWarnings()).toEqual([]);
  });
});
