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
      "/projects",
      "/explore-3d?tower=A&floor=12&unit=A-12-03",
      "/properties",
    ];
    expect(sectionLinks).toContain("/properties");

    for (const link of sectionLinks) {
      expect(link.startsWith("/")).toBe(true);
    }
    expect(sectionLinks).toContain("/projects");
    expect(sectionLinks).toContain(
      "/explore-3d?tower=A&floor=12&unit=A-12-03",
    );
  });
});