"use client";

import { useEffect, useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface ElevoraStore {
  wishlistIds: string[];
  compareIds: string[];
  /** Stable listing ID selected for the standalone EMI calculator. */
  emiListingId: string | null;
  toggleWishlist: (id: string) => { added: boolean };
  removeFromWishlist: (id: string) => void;
  clearWishlist: () => void;
  toggleCompare: (id: string) => { added: boolean; limitReached: boolean };
  addToCompare: (id: string) => { added: boolean; limitReached: boolean };
  removeFromCompare: (id: string) => void;
  clearCompare: () => void;
  setEmiListing: (id: string | null) => void;
  isWishlisted: (id: string) => boolean;
  isCompared: (id: string) => boolean;
}

export const MAX_COMPARE_ITEMS = 4;

export const useElevoraStore = create<ElevoraStore>()(
  persist(
    (set, get) => ({
      wishlistIds: [],
      compareIds: [],
      emiListingId: null,
      toggleWishlist: (id) => {
        const exists = get().wishlistIds.includes(id);
        set((state) => ({
          wishlistIds: exists
            ? state.wishlistIds.filter((item) => item !== id)
            : [...state.wishlistIds, id],
        }));
        return { added: !exists };
      },
      removeFromWishlist: (id) =>
        set((state) => ({
          wishlistIds: state.wishlistIds.filter((item) => item !== id),
        })),
      clearWishlist: () => set({ wishlistIds: [] }),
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
      addToCompare: (id) => {
        const state = get();
        if (state.compareIds.includes(id)) {
          return { added: true, limitReached: false };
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
      setEmiListing: (emiListingId) => set({ emiListingId }),
      isWishlisted: (id) => get().wishlistIds.includes(id),
      isCompared: (id) => get().compareIds.includes(id),
    }),
    {
      name: "elevora-local-collection",
      partialize: (state) => ({
        wishlistIds: state.wishlistIds,
        compareIds: state.compareIds,
        emiListingId: state.emiListingId,
      }),
    },
  ),
);

/** Rehydrate persisted guest choices after the first client render. */
export function useElevoraStoreHydration() {
  useEffect(() => {
    void useElevoraStore.persist.rehydrate();
  }, []);
}

const subscribe = () => () => {};

/** Hydration-safe client flag. */
export function useMounted(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
