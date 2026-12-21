"use client";

import { useEffect } from "react";

import type { FloorPlanLayoutId } from "@/types/floor-plan";

export function useTourUrlSync({
  propertyKey,
  layoutId,
  roomId,
}: {
  propertyKey: string;
  layoutId: string;
  roomId: string;
}) {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (propertyKey && propertyKey !== "standalone") {
      params.set("unit", propertyKey);
    } else {
      params.delete("unit");
    }
    params.set("layout", layoutId);
    params.set("room", roomId);
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}?${params.toString()}`,
    );
  }, [layoutId, propertyKey, roomId]);
}

export function getVirtualTourLink({
  unitId,
  layoutId,
  roomId,
  tower,
  floor,
}: {
  unitId?: string | null;
  layoutId: FloorPlanLayoutId | string;
  roomId?: string | null;
  tower?: string | null;
  floor?: number | null;
}): string {
  const params = new URLSearchParams();
  params.set("layout", layoutId);
  if (unitId) params.set("unit", unitId);
  if (roomId) params.set("room", roomId);
  if (tower) params.set("tower", tower);
  if (floor) params.set("floor", String(floor));
  return `/virtual-tour?${params.toString()}`;
}
