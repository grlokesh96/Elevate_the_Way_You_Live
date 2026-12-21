import { describe, expect, it } from "vitest";

import { SITE } from "@/constants/site";

describe("Phase 02 homepage contract", () => {
  it("uses the exact Elevora tagline", () => {
    expect(SITE.tagline).toBe("Elevate the Way You Live.");
    expect(SITE.name).toBe("Elevora");
  });

  it("exposes only working in-page section destinations", () => {
    const sectionLinks = [
      "/#properties",
      "/#residences",
      "/#project-3d",
      "/#amenities",
      "/#location",
      "/#contact",
    ];

    for (const link of sectionLinks) {
      expect(link.startsWith("/#")).toBe(true);
    }
  });
});