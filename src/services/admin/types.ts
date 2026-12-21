import type { Listing, Project } from "@/types";
import type { Booking } from "@/types/booking";
import type { AccountEnquiry } from "@/types/auth";

export interface AdminCustomerRow {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: "customer" | "admin";
  isDemo: boolean;
  createdAt: string;
  bookings: number;
  enquiries: number;
  wishlist: number;
}

export interface AdminDashboardData {
  totalProperties: number;
  availableApartments: number;
  soldApartments: number;
  reservedApartments: number;
  unavailableApartments: number;
  customerEnquiries: number;
  scheduledVisits: number;
  confirmedVisits: number;
  cancelledVisits: number;
  customers: number;
  recentBookings: Booking[];
  recentEnquiries: AccountEnquiry[];
  occupancyByTower: { tower: string; available: number; total: number }[];
  bookingsByDay: { date: string; count: number }[];
}

export interface AdminGateway {
  listBookings(): Promise<Booking[]>;
  listEnquiries(): Promise<AccountEnquiry[]>;
  listCustomers(): Promise<AdminCustomerRow[]>;
  updateEnquiryStatus(
    id: string,
    status: AccountEnquiry["status"],
  ): Promise<void>;
  updateBookingStatus(
    id: string,
    status: Booking["status"],
  ): Promise<void>;
  dashboard(): Promise<AdminDashboardData>;
  saveProperty(input: import("@/types/admin").AdminPropertyInput): Promise<string>;
  deleteProperty(id: string): Promise<void>;
  saveProject(input: import("@/types/admin").AdminProjectInput): Promise<string>;
  deleteProject(id: string): Promise<void>;
  setApartmentStatus(
    id: string,
    status: "available" | "reserved" | "sold" | "unavailable",
  ): Promise<void>;
}

export function buildDashboardFromRows({
  properties,
  inventory,
  enquiries,
  bookings,
  customers,
}: {
  properties: Listing[];
  inventory: { towerCode: string; status: string }[];
  enquiries: AccountEnquiry[];
  bookings: Booking[];
  customers: AdminCustomerRow[];
}): AdminDashboardData {
  const activeBookings = bookings.filter(
    (booking) => booking.status !== "cancelled",
  );
  const dayCounts = new Map<string, number>();
  for (const booking of activeBookings) {
    dayCounts.set(
      booking.preferredDate,
      (dayCounts.get(booking.preferredDate) ?? 0) + 1,
    );
  }

  return {
    totalProperties: properties.length,
    availableApartments: inventory.filter(
      (unit) => unit.status === "available",
    ).length,
    soldApartments: inventory.filter((unit) => unit.status === "sold").length,
    reservedApartments: inventory.filter(
      (unit) => unit.status === "reserved",
    ).length,
    unavailableApartments: inventory.filter(
      (unit) => unit.status === "unavailable",
    ).length,
    customerEnquiries: enquiries.length,
    scheduledVisits: activeBookings.length,
    confirmedVisits: bookings.filter(
      (booking) => booking.status === "confirmed",
    ).length,
    cancelledVisits: bookings.filter(
      (booking) => booking.status === "cancelled",
    ).length,
    customers: customers.length,
    recentBookings: [...bookings]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6),
    recentEnquiries: [...enquiries]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6),
    occupancyByTower: ["A", "B", "C"].map((tower) => ({
      tower,
      available: inventory.filter(
        (unit) => unit.towerCode === tower && unit.status === "available",
      ).length,
      total: inventory.filter((unit) => unit.towerCode === tower).length,
    })),
    bookingsByDay: Array.from(dayCounts.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date)),
  };
}

export type { Project };