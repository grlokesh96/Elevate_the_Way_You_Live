import type { Metadata } from "next";

import { VirtualTourExperience } from "@/components/virtual-tour/virtual-tour-experience";
import { resolveFloorPlanContext } from "@/lib/floor-plan-context";

export const metadata: Metadata = {
  title: "Virtual Interior Tour",
  description:
    "Walk through a procedural 360-degree Elevora apartment, customise walls, flooring, furniture and lighting, then save your preferences locally.",
  alternates: {
    canonical: "/virtual-tour",
  },
};

export default async function VirtualTourPage({
  searchParams,
}: {
  searchParams: Promise<{
    unit?: string;
    layout?: string;
    room?: string;
  }>;
}) {
  const params = await searchParams;
  const context = resolveFloorPlanContext(
    params.unit ?? null,
    params.layout ?? null,
  );

  return (
    <VirtualTourExperience
      initialContext={context}
      initialRoomId={params.room ?? null}
    />
  );
}
