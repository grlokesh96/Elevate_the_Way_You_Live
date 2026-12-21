import type { AccountData, AccountEnquiry } from "@/types/auth";
import { DEMO_AUTH_STORAGE } from "@/constants/auth";
import { getLocalReceipts } from "@/lib/local-receipts";
import { getRecentlyViewed } from "@/lib/recently-viewed";
import {
  cancelLocalBooking,
  createLocalBooking,
  getLocalSlotAvailability,
  rescheduleLocalBooking,
  toAccountBookings,
} from "@/services/booking/local-booking";

interface LocalAccountRecord {
  initialized: boolean;
  wishlistIds: string[];
  compareIds: string[];
  recentlyViewedIds: string[];
  emiListingId: string | null;
  enquiries: AccountData["enquiries"];
  bookings: AccountData["bookings"];
  interiorConfigurations: AccountData["interiorConfigurations"];
  emiCalculations: AccountData["emiCalculations"];
}

function keyFor(userId: string) {
  return `${DEMO_AUTH_STORAGE.accountDataPrefix}${userId}`;
}

function readGuestCollection(): {
  wishlistIds: string[];
  compareIds: string[];
  emiListingId: string | null;
} {
  if (typeof window === "undefined") {
    return { wishlistIds: [], compareIds: [], emiListingId: null };
  }
  try {
    const stored = window.localStorage.getItem("elevora-local-collection");
    if (!stored) return { wishlistIds: [], compareIds: [], emiListingId: null };
    const parsed = JSON.parse(stored) as {
      state?: {
        wishlistIds?: string[];
        compareIds?: string[];
        emiListingId?: string | null;
      };
      wishlistIds?: string[];
      compareIds?: string[];
      emiListingId?: string | null;
    };
    const state = parsed.state ?? parsed;
    return {
      wishlistIds: Array.isArray(state.wishlistIds) ? state.wishlistIds : [],
      compareIds: Array.isArray(state.compareIds) ? state.compareIds : [],
      emiListingId: state.emiListingId ?? null,
    };
  } catch {
    return { wishlistIds: [], compareIds: [], emiListingId: null };
  }
}

function readGuestTourConfigurations(): AccountData["interiorConfigurations"] {
  if (typeof window === "undefined") return [];
  try {
    const stored = window.localStorage.getItem(
      "elevora-virtual-tour-preferences",
    );
    if (!stored) return [];
    const parsed = JSON.parse(stored) as {
      state?: { records?: Record<string, Record<string, unknown>> };
    };
    const records = parsed.state?.records ?? {};
    return Object.values(records).map((record) => ({
      id: `config-${String(record.propertyKey)}-${String(record.layoutId)}`,
      propertyKey: String(record.propertyKey),
      layoutId: String(record.layoutId),
      wallColor: String(record.wallColor),
      flooring: String(record.flooring),
      furnitureStyle: String(record.furnitureStyle),
      lighting: String(record.lighting),
      savedAt:
        typeof record.savedAt === "string"
          ? record.savedAt
          : new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

function claimGuestCategory(userId: string, category: string): boolean {
  if (typeof window === "undefined") return false;
  const key = `elevora-demo-claim:${category}`;
  try {
    const owner = window.localStorage.getItem(key);
    if (owner) return owner === userId;
    window.localStorage.setItem(key, userId);
    return true;
  } catch {
    return false;
  }
}

function readGuestReceipts(userId: string): AccountEnquiry[] {
  const ownsGuestReceipts = claimGuestCategory(userId, "receipts");
  return getLocalReceipts()
    .filter(
      (receipt) =>
        (ownsGuestReceipts && !receipt.userId) || receipt.userId === userId,
    )
    .map((receipt) => ({
      id: receipt.reference,
      reference: receipt.reference,
      name: receipt.name,
      email: receipt.email,
      summary: receipt.summary,
      status: "local" as const,
      createdAt: receipt.savedAt,
    }));
}

function defaultRecord(): LocalAccountRecord {
  return {
    initialized: false,
    wishlistIds: [],
    compareIds: [],
    recentlyViewedIds: [],
    emiListingId: null,
    enquiries: [],
    bookings: [],
    interiorConfigurations: [],
    emiCalculations: [],
  };
}

function readRecord(userId: string): LocalAccountRecord {
  if (typeof window === "undefined") return defaultRecord();
  try {
    const stored = window.localStorage.getItem(keyFor(userId));
    if (!stored) return defaultRecord();
    return { ...defaultRecord(), ...(JSON.parse(stored) as LocalAccountRecord) };
  } catch {
    return defaultRecord();
  }
}

function writeRecord(userId: string, record: LocalAccountRecord) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(keyFor(userId), JSON.stringify(record));
  } catch {
    // Account data remains usable in memory if storage is full.
  }
}

export const localAccountGateway = {
  async load(userId: string): Promise<AccountData> {
    const record = readRecord(userId);
    const profiles = await import("@/services/auth/local-auth").then(
      (module) => module.localAuthGateway.getProfile(userId),
    );
    if (!profiles) throw new Error("Local demo profile not found.");

    if (!record.initialized) {
      const guest = readGuestCollection();
      if (claimGuestCategory(userId, "collection")) {
        record.wishlistIds = Array.from(
          new Set([...guest.wishlistIds, ...record.wishlistIds]),
        );
        record.compareIds = Array.from(
          new Set([...guest.compareIds, ...record.compareIds]),
        ).slice(0, 4);
        record.emiListingId = guest.emiListingId ?? record.emiListingId;
      }
      if (claimGuestCategory(userId, "recently-viewed")) {
        record.recentlyViewedIds = getRecentlyViewed();
      }
      if (claimGuestCategory(userId, "bookings") && typeof window !== "undefined") {
        try {
          const stored = window.localStorage.getItem("elevora-demo-bookings");
          if (stored) {
            const parsed = JSON.parse(stored) as {
              bookings?: { userId: string }[];
            };
            if (parsed.bookings) {
              const migrated = parsed.bookings.map((booking) =>
                booking.userId === "guest-local"
                  ? { ...booking, userId }
                  : booking,
              );
              window.localStorage.setItem(
                "elevora-demo-bookings",
                JSON.stringify({ bookings: migrated }),
              );
            }
          }
        } catch {
          // Guest bookings remain in local storage if migration fails.
        }
      }
      if (claimGuestCategory(userId, "tour")) {
        record.interiorConfigurations = [
          ...readGuestTourConfigurations(),
          ...record.interiorConfigurations,
        ];
      }
      record.enquiries = [
        ...readGuestReceipts(userId),
        ...record.enquiries,
      ];
      record.initialized = true;
      writeRecord(userId, record);
    }

    return {
      profile: profiles,
      wishlistIds: record.wishlistIds,
      compareIds: record.compareIds,
      recentlyViewedIds: record.recentlyViewedIds,
      emiListingId: record.emiListingId,
      enquiries: record.enquiries,
      bookings: toAccountBookings(userId),
      interiorConfigurations: record.interiorConfigurations,
      emiCalculations: record.emiCalculations,
    };
  },

  async saveWishlist(userId: string, ids: string[]) {
    const record = readRecord(userId);
    record.initialized = true;
    record.wishlistIds = Array.from(new Set(ids));
    writeRecord(userId, record);
  },

  async saveCompare(userId: string, ids: string[]) {
    const record = readRecord(userId);
    record.initialized = true;
    record.compareIds = Array.from(new Set(ids)).slice(0, 4);
    writeRecord(userId, record);
  },

  async saveEmiListing(userId: string, id: string | null) {
    const record = readRecord(userId);
    record.initialized = true;
    record.emiListingId = id;
    writeRecord(userId, record);
  },

  async saveRecentlyViewed(userId: string, ids: string[]) {
    const record = readRecord(userId);
    record.initialized = true;
    record.recentlyViewedIds = Array.from(new Set(ids)).slice(0, 8);
    writeRecord(userId, record);
  },

  async saveEmiCalculation(
    userId: string,
    calculation: Omit<AccountData["emiCalculations"][number], "id" | "savedAt">,
  ) {
    const record = readRecord(userId);
    const saved = {
      ...calculation,
      id: `emi-${Date.now().toString(36)}`,
      savedAt: new Date().toISOString(),
    };
    record.emiCalculations = [saved, ...record.emiCalculations].slice(0, 20);
    writeRecord(userId, record);
    return saved;
  },

  async deleteEmiCalculation(userId: string, id: string) {
    const record = readRecord(userId);
    record.emiCalculations = record.emiCalculations.filter(
      (item) => item.id !== id,
    );
    writeRecord(userId, record);
  },

  async saveEnquiry(
    userId: string,
    enquiry: Omit<AccountData["enquiries"][number], "id" | "createdAt">,
  ) {
    const record = readRecord(userId);
    const saved = {
      ...enquiry,
      id: `enquiry-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
    };
    record.enquiries = [saved, ...record.enquiries].slice(0, 50);
    writeRecord(userId, record);
    return saved;
  },

  async createBooking(
    userId: string,
    input: Omit<import("@/types/booking").BookingInput, "userId">,
  ) {
    return createLocalBooking({ ...input, userId });
  },

  async rescheduleBooking(
    userId: string,
    bookingId: string,
    preferredDate: string,
    timeSlot: import("@/types/booking").TimeSlotId,
  ) {
    return rescheduleLocalBooking(userId, bookingId, preferredDate, timeSlot);
  },

  async cancelBooking(userId: string, bookingId: string) {
    return cancelLocalBooking(userId, bookingId);
  },

  async getSlotAvailability(propertyId: string, date: string) {
    return getLocalSlotAvailability(propertyId, date);
  },

  async saveInteriorConfiguration(
    userId: string,
    configuration: Omit<
      AccountData["interiorConfigurations"][number],
      "id" | "savedAt"
    >,
  ) {
    const record = readRecord(userId);
    const saved = {
      ...configuration,
      id: `config-${configuration.propertyKey}-${configuration.layoutId}`,
      savedAt: new Date().toISOString(),
    };
    record.interiorConfigurations = [
      saved,
      ...record.interiorConfigurations.filter(
        (item) =>
          !(item.propertyKey === saved.propertyKey &&
            item.layoutId === saved.layoutId),
      ),
    ];
    writeRecord(userId, record);
    return saved;
  },
};

export default localAccountGateway;