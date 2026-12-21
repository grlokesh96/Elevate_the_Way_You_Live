import type { AccountData } from "@/types/auth";
import { useElevoraStore } from "@/store/use-elevora-store";
import { useVirtualTourStore } from "@/store/use-virtual-tour-store";

const GUEST_SNAPSHOT_KEY = "elevora-guest-account-snapshot";

interface GuestSnapshot {
  collection: string | null;
  tour: string | null;
  recentlyViewed: string | null;
}

function readStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage failures.
  }
}

export function captureGuestAccountSnapshot() {
  if (typeof window === "undefined") return;
  try {
    if (window.sessionStorage.getItem(GUEST_SNAPSHOT_KEY)) return;
    const snapshot: GuestSnapshot = {
      collection: readStorage("elevora-local-collection"),
      tour: readStorage("elevora-virtual-tour-preferences"),
      recentlyViewed: readStorage("elevora-recently-viewed"),
    };
    window.sessionStorage.setItem(GUEST_SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
    // Session storage may be unavailable.
  }
}

export function restoreGuestAccountSnapshot() {
  if (typeof window === "undefined") return;
  try {
    const stored = window.sessionStorage.getItem(GUEST_SNAPSHOT_KEY);
    if (!stored) return;
    const snapshot = JSON.parse(stored) as GuestSnapshot;
    writeStorage("elevora-local-collection", snapshot.collection);
    writeStorage("elevora-virtual-tour-preferences", snapshot.tour);
    writeStorage("elevora-recently-viewed", snapshot.recentlyViewed);
    window.sessionStorage.removeItem(GUEST_SNAPSHOT_KEY);

    void useElevoraStore.persist.rehydrate();
    void useVirtualTourStore.persist.rehydrate();
  } catch {
    // Ignore restore errors; guest state may simply remain as-is.
  }
}

export function applyAccountToLocalStores(data: AccountData) {
  useElevoraStore.setState({
    wishlistIds: data.wishlistIds,
    compareIds: data.compareIds,
    emiListingId: data.emiListingId,
  });

  const records: Record<string, unknown> = {};
  for (const config of data.interiorConfigurations) {
    const key = `${config.propertyKey}::${config.layoutId}`;
    records[key] = {
      propertyKey: config.propertyKey,
      layoutId: config.layoutId,
      wallColor: config.wallColor,
      flooring: config.flooring,
      furnitureStyle: config.furnitureStyle,
      lighting: config.lighting,
      savedAt: config.savedAt,
      updatedAt: config.savedAt,
    };
  }

  useVirtualTourStore.setState({
    records: records as never,
    currentKey:
      data.interiorConfigurations[0]
        ? `${data.interiorConfigurations[0].propertyKey}::${data.interiorConfigurations[0].layoutId}`
        : "standalone::3bhk-signature",
  });
}

export function applyGuestCollectionToStores() {
  if (typeof window === "undefined") return;
  void useElevoraStore.persist.rehydrate();
  void useVirtualTourStore.persist.rehydrate();
}
