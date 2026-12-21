const RECENTLY_VIEWED_KEY = "elevora-recently-viewed";
const MAX_RECENT = 6;

export function recordRecentlyViewed(listingId: string): string[] {
  if (typeof window === "undefined") return [listingId];

  try {
    const stored = window.localStorage.getItem(RECENTLY_VIEWED_KEY);
    const ids: string[] = stored ? JSON.parse(stored) : [];
    const next = [listingId, ...ids.filter((id) => id !== listingId)].slice(
      0,
      MAX_RECENT,
    );
    window.localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent("elevora:recently-viewed"));
    return next;
  } catch {
    return [listingId];
  }
}

export function getRecentlyViewed(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = window.localStorage.getItem(RECENTLY_VIEWED_KEY);
    return stored ? (JSON.parse(stored) as string[]) : [];
  } catch {
    return [];
  }
}

export function clearRecentlyViewed() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(RECENTLY_VIEWED_KEY);
    window.dispatchEvent(new CustomEvent("elevora:recently-viewed"));
  } catch {
    // Local storage may be unavailable; nothing else to do.
  }
}
