"use client";

import { useEffect } from "react";

import {
  parseFloorPlanUrl,
  serializeFloorPlanUrl,
} from "@/lib/floor-plan-selection";
import { useFloorPlanStore } from "@/store/use-floor-plan-store";

export function useFloorPlanUrlSync() {
  useEffect(() => {
    const hydrateFromUrl = () => {
      const parsed = parseFloorPlanUrl(
        new URLSearchParams(window.location.search),
      );
      useFloorPlanStore.getState().hydrate(parsed);
    };

    hydrateFromUrl();

    const unsubscribe = useFloorPlanStore.subscribe((state, previous) => {
      if (!state.hydrated) return;
      if (
        state.layoutId === previous.layoutId &&
        state.view === previous.view &&
        state.furnishing === previous.furnishing &&
        state.selectedRoomId === previous.selectedRoomId &&
        state.level === previous.level &&
        state.zoom === previous.zoom &&
        state.unitId === previous.unitId &&
        state.tower === previous.tower &&
        state.floor === previous.floor
      ) {
        return;
      }

      const params = serializeFloorPlanUrl({
        layoutId: state.layoutId,
        view: state.view,
        furnishing: state.furnishing,
        selectedRoomId: state.selectedRoomId,
        level: state.level,
        zoom: state.zoom,
        unitId: state.unitId,
        tower: state.tower,
        floor: state.floor,
      });
      window.history.replaceState(
        window.history.state,
        "",
        `${window.location.pathname}?${params.toString()}`,
      );
    });

    window.addEventListener("popstate", hydrateFromUrl);
    return () => {
      unsubscribe();
      window.removeEventListener("popstate", hydrateFromUrl);
    };
  }, []);
}

export default useFloorPlanUrlSync;