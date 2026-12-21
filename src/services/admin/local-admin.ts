import { DEMO_AUTH_STORAGE, DEMO_PROFILE_SEEDS } from "@/constants/auth";
import { getLocalBookings } from "@/services/booking/local-booking";
import { localAuthGateway } from "@/services/auth/local-auth";
import { useAdminDataStore } from "@/store/use-admin-data-store";
import { buildDashboardFromRows } from "@/services/admin/types";
import type { AccountEnquiry } from "@/types/auth";
import type { AdminGateway, AdminCustomerRow } from "@/services/admin/types";

interface LocalAccountRecord {
  wishlistIds?: string[];
  enquiries?: AccountEnquiry[];
}

function readAccountRecord(userId: string): LocalAccountRecord {
  if (typeof window === "undefined") return {};
  try {
    const stored = window.localStorage.getItem(
      `${DEMO_AUTH_STORAGE.accountDataPrefix}${userId}`,
    );
    return stored ? (JSON.parse(stored) as LocalAccountRecord) : {};
  } catch {
    return {};
  }
}

export async function listLocalCustomers(): Promise<AdminCustomerRow[]> {
  const profiles = (await localAuthGateway.listDemoProfiles?.()) ?? [];
  const bookings = getLocalBookings();
  return profiles.map((profile) => {
    const record = readAccountRecord(profile.id);
    const enquiries = record.enquiries ?? [];
    const userBookings = bookings.filter(
      (booking) => booking.userId === profile.id,
    );
    return {
      id: profile.id,
      email: profile.email,
      fullName: profile.fullName,
      phone: profile.phone,
      role: profile.role,
      isDemo: profile.isDemo,
      createdAt: profile.createdAt,
      bookings: userBookings.length,
      enquiries: enquiries.length,
      wishlist: record.wishlistIds?.length ?? 0,
    };
  });
}

export async function listLocalEnquiries(): Promise<AccountEnquiry[]> {
  const profiles = (await localAuthGateway.listDemoProfiles?.()) ?? [];
  const all: AccountEnquiry[] = [];
  for (const profile of profiles) {
    const record = readAccountRecord(profile.id);
    all.push(...(record.enquiries ?? []));
  }

  if (typeof window !== "undefined") {
    try {
      const claimed = new Set(
        Object.keys(window.localStorage)
          .filter((key) => key.startsWith("elevora-demo-claim:"))
          .map((key) => window.localStorage.getItem(key)),
      );
      const stored = window.localStorage.getItem("elevora-local-receipts");
      if (stored) {
        const receipts = JSON.parse(stored) as {
          reference: string;
          name: string;
          email: string;
          summary: string;
          savedAt: string;
          userId?: string;
        }[];
        for (const receipt of receipts) {
          if (receipt.userId && claimed.has(receipt.userId)) continue;
          if (all.some((item) => item.id === receipt.reference)) continue;
          all.push({
            id: receipt.reference,
            reference: receipt.reference,
            name: receipt.name,
            email: receipt.email,
            summary: receipt.summary,
            status: "local",
            createdAt: receipt.savedAt,
          });
        }
      }
    } catch {
      // Ignore malformed local receipts.
    }
  }

  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function updateAccountEnquiry(
  userId: string,
  id: string,
  status: AccountEnquiry["status"],
) {
  if (typeof window === "undefined") return;
  const key = `${DEMO_AUTH_STORAGE.accountDataPrefix}${userId}`;
  try {
    const stored = window.localStorage.getItem(key);
    if (!stored) return;
    const record = JSON.parse(stored) as {
      enquiries?: AccountEnquiry[];
    };
    record.enquiries = (record.enquiries ?? []).map((enquiry) =>
      enquiry.id === id ? { ...enquiry, status } : enquiry,
    );
    window.localStorage.setItem(key, JSON.stringify(record));
  } catch {
    // Ignore update errors.
  }
}

export const localAdminGateway: AdminGateway = {
  async listBookings() {
    return getLocalBookings();
  },

  async listEnquiries() {
    return listLocalEnquiries();
  },

  async listCustomers() {
    return listLocalCustomers();
  },

  async updateEnquiryStatus(id, status) {
    const profiles = (await localAuthGateway.listDemoProfiles?.()) ?? [];
    for (const profile of profiles) {
      updateAccountEnquiry(profile.id, id, status);
    }
    // Guest receipts are local-only and cannot be changed after submission.
  },

  async updateBookingStatus(id, status) {
    const bookings = getLocalBookings().map((booking) =>
      booking.id === id
        ? {
            ...booking,
            status,
            updatedAt: new Date().toISOString(),
            cancelledAt:
              status === "cancelled"
                ? new Date().toISOString()
                : booking.cancelledAt,
          }
        : booking,
    );
    window.localStorage.setItem(
      "elevora-demo-bookings",
      JSON.stringify({ bookings }),
    );
    window.dispatchEvent(new Event("elevora:bookings-changed"));
  },

  async dashboard() {
    const state = useAdminDataStore.getState();
    const enquiries = await listLocalEnquiries();
    const bookings = getLocalBookings();
    const customers = await listLocalCustomers();
    return buildDashboardFromRows({
      properties: state.properties,
      inventory: state.inventoryUnits,
      enquiries,
      bookings,
      customers,
    });
  },

  async saveProperty(input) {
    return useAdminDataStore.getState().upsertProperty(input);
  },

  async deleteProperty(id) {
    useAdminDataStore.getState().deleteProperty(id);
  },

  async saveProject(input) {
    return useAdminDataStore.getState().upsertProject(input);
  },

  async deleteProject(id) {
    useAdminDataStore.getState().deleteProject(id);
  },

  async setApartmentStatus(id, status) {
    useAdminDataStore.getState().setApartmentStatus(id, status);
  },
};

export default localAdminGateway;