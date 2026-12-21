"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface ElevoraStore {
  wishlistIds: string[];
  compareIds: string[];
  toggleWishlist: (id: string) => void;
  toggleCompare: (id: string) => { added: boolean; limitReached: boolean };
  removeFromCompare: (id: string) => void;
  clearCompare: () => void;
  isWishlisted: (id: string) => boolean;
  isCompared: (id: string) => boolean;
}

export const MAX_COMPARE_ITEMS = 3;

export const useElevoraStore = create<ElevoraStore>()(
  persist(
    (set, get) => ({
      wishlistIds: [],
      compareIds: [],
      toggleWishlist: (id) =>
        set((state) => ({
          wishlistIds: state.wishlistIds.includes(id)
            ? state.wishlistIds.filter((item) => item !== id)
            : [...state.wishlistIds, id],
        })),
      toggleCompare: (id) => {
        const state = get();
        if (state.compareIds.includes(id)) {
          set({
            compareIds: state.compareIds.filter((item) => item !== id),
          });
          return { added: false, limitReached: false };
        }

        if (state.compareIds.length >= MAX_COMPARE_ITEMS) {
          return { added: false, limitReached: true };
        }

        set({ compareIds: [...state.compareIds, id] });
        return { added: true, limitReached: false };
      },
      removeFromCompare: (id) =>
        set((state) => ({
          compareIds: state.compareIds.filter((item) => item !== id),
        })),
      clearCompare: () => set({ compareIds: [] }),
      isWishlisted: (id) => get().wishlistIds.includes(id),
      isCompared: (id) => get().compareIds.includes(id),
    }),
    {
      name: "elevora-local-collection",
      partialize: (state) => ({
        wishlistIds: state.wishlistIds,
        compareIds: state.compareIds,
      }),
    },
  ),
);

/** Rehydrate persisted selections after the first client render. */
export function useElevoraStoreHydration() {
  useEffect(() => {
    void useElevoraStore.persist.rehydrate();
  }, []);
}

export { useMounted } from "@/hooks/use-reduced-motion";
