import type { Metadata } from "next";

import { FloorPlanExplorer } from "@/components/floor-plans/floor-plan-explorer";
import { resolveFloorPlanContext } from "@/lib/floor-plan-context";

export const metadata: Metadata = {
  title: "Interactive Floor Plans",
  description:
    "Explore six dimensioned Elevora layouts in 2D and 3D: 1 BHK, 2 BHK, 3 BHK, 4 BHK, duplex and penthouse. Select rooms, toggle furnishing and keep exact dimensions.",
  alternates: {
    canonical: "/floor-plans",
  },
};

export default async function FloorPlansPage({
  searchParams,
}: {
  searchParams: Promise<{ unit?: string; layout?: string }>;
}) {
  const params = await searchParams;
  const context = resolveFloorPlanContext(
    params.unit ?? null,
    params.layout ?? null,
  );

  return (
    <FloorPlanExplorer
      initialContext={context}
      applyContextLayout={!params.layout}
    />
  );
}
