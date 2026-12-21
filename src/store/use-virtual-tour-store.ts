"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import { DEFAULT_TOUR_PREFERENCES } from "@/constants/virtual-tour";
import type {
  FlooringId,
  FurnitureStyleId,
  LightingModeId,
  VirtualTourPreferences,
  WallColorId,
} from "@/types/virtual-tour";

export function getTourPreferenceKey(
  propertyKey: string,
  layoutId: string,
): string {
  return `${propertyKey}::${layoutId}`;
}

export function createDefaultPreferences(
  propertyKey: string,
  layoutId: string,
): VirtualTourPreferences {
  const now = new Date().toISOString();
  return {
    propertyKey,
    layoutId,
    ...DEFAULT_TOUR_PREFERENCES,
    savedAt: null,
    updatedAt: now,
  };
}

interface VirtualTourState {
  records: Record<string, VirtualTourPreferences>;
  currentKey: string;
  comparisonMode: "single" | "compare";
  initialize: (propertyKey: string, layoutId: string) => void;
  updatePreference: (
    propertyKey: string,
    layoutId: string,
    patch: Partial<
      Pick<
        VirtualTourPreferences,
        "wallColor" | "flooring" | "furnitureStyle" | "lighting"
      >
    >,
  ) => void;
  savePreferences: (
    propertyKey: string,
    layoutId: string,
  ) => VirtualTourPreferences;
  resetPreferences: (
    propertyKey: string,
    layoutId: string,
  ) => VirtualTourPreferences;
  setComparisonMode: (mode: "single" | "compare") => void;
  getPreferences: (
    propertyKey: string,
    layoutId: string,
  ) => VirtualTourPreferences;
}

function ensureRecord(
  records: Record<string, VirtualTourPreferences>,
  propertyKey: string,
  layoutId: string,
): VirtualTourPreferences {
  const key = getTourPreferenceKey(propertyKey, layoutId);
  return records[key] ?? createDefaultPreferences(propertyKey, layoutId);
}

export const useVirtualTourStore = create<VirtualTourState>()(
  persist(
    (set, get) => ({
      records: {},
      currentKey: getTourPreferenceKey("standalone", "3bhk-signature"),
      comparisonMode: "single",
      initialize: (propertyKey, layoutId) => {
        const key = getTourPreferenceKey(propertyKey, layoutId);
        set((state) => {
          if (state.records[key]) return { currentKey: key };
          return {
            currentKey: key,
            records: {
              ...state.records,
              [key]: createDefaultPreferences(propertyKey, layoutId),
            },
          };
        });
      },
      updatePreference: (propertyKey, layoutId, patch) => {
        const key = getTourPreferenceKey(propertyKey, layoutId);
        set((state) => {
          const current = ensureRecord(state.records, propertyKey, layoutId);
          return {
            currentKey: key,
            records: {
              ...state.records,
              [key]: {
                ...current,
                ...patch,
                propertyKey,
                layoutId,
                updatedAt: new Date().toISOString(),
              },
            },
          };
        });
      },
      savePreferences: (propertyKey, layoutId) => {
        const key = getTourPreferenceKey(propertyKey, layoutId);
        let saved: VirtualTourPreferences = createDefaultPreferences(
          propertyKey,
          layoutId,
        );
        set((state) => {
          const current = ensureRecord(state.records, propertyKey, layoutId);
          saved = {
            ...current,
            propertyKey,
            layoutId,
            savedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          return {
            currentKey: key,
            records: { ...state.records, [key]: saved },
          };
        });
        return saved;
      },
      resetPreferences: (propertyKey, layoutId) => {
        const key = getTourPreferenceKey(propertyKey, layoutId);
        const reset = createDefaultPreferences(propertyKey, layoutId);
        set((state) => ({
          currentKey: key,
          records: { ...state.records, [key]: reset },
        }));
        return reset;
      },
      setComparisonMode: (comparisonMode) => set({ comparisonMode }),
      getPreferences: (propertyKey, layoutId) =>
        ensureRecord(get().records, propertyKey, layoutId),
    }),
    {
      name: "elevora-virtual-tour-preferences",
      partialize: (state) => ({ records: state.records }),
    },
  ),
);

export type { FlooringId, FurnitureStyleId, LightingModeId, WallColorId };

export default useVirtualTourStore;