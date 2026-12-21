"use client";

import { useEffect } from "react";

import {
  buildExplorerUrl,
  parseExplorerSelection,
} from "@/lib/explorer-selection";
import { useExplorerStore } from "@/store/use-explorer-store";

/**
 * One selection state is shared by the 3D scene, accessible list, panel and
 * URL. The URL is replaced without a route transition and restored on reload.
 */
export function useExplorerUrlSync() {
  useEffect(() => {
    const hydrateFromUrl = () => {
      const selection = parseExplorerSelection(
        new URLSearchParams(window.location.search),
      );
      useExplorerStore.getState().hydrate(selection);
    };

    hydrateFromUrl();

    const unsubscribe = useExplorerStore.subscribe((state, previous) => {
      if (state.selection === previous.selection) return;
      if (!state.hydrated) return;

      const url = buildExplorerUrl(
        window.location.pathname,
        state.selection,
      );
      window.history.replaceState(window.history.state, "", url);
    });

    window.addEventListener("popstate", hydrateFromUrl);
    return () => {
      unsubscribe();
      window.removeEventListener("popstate", hydrateFromUrl);
    };
  }, []);
}

export default useExplorerUrlSync;