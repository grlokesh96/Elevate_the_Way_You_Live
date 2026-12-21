import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DEMO_PROFILE_SEEDS } from "@/constants/auth";
import { localAuthGateway } from "@/services/auth/local-auth";
import { localAccountGateway } from "@/services/account/local-account";
import {
  cancelLocalBooking,
  createLocalBooking,
  getLocalSlotAvailability,
  rescheduleLocalBooking,
} from "@/services/booking/local-booking";
import { localAdminGateway } from "@/services/admin/local-admin";
import { useAdminDataStore } from "@/store/use-admin-data-store";
import { useElevoraStore } from "@/store/use-elevora-store";
import {
  addDaysToDateString,
  getEarliestBookableDate,
  getLatestBookableDate,
  getTodayInKolkata,
  isBookableDate,
} from "@/lib/booking-schedule";
import { AVAILABILITY_LABELS, getInventoryUnitById } from "@/data/inventory";
import { AdminBookings } from "@/components/admin/admin-bookings";
import { AdminApartments } from "@/components/admin/admin-apartments";

const CUSTOMER_A = DEMO_PROFILE_SEEDS[0];
const CUSTOMER_B = DEMO_PROFILE_SEEDS[1];
const ADMIN = DEMO_PROFILE_SEEDS[2];
const PROPERTY_ID = "listing-aurum-sky-1204";

function clearStorage() {
  window.localStorage.clear();
  window.sessionStorage.clear();
  useAdminDataStore.getState().resetToSeed();
  useElevoraStore.setState({
    wishlistIds: [],
    compareIds: [],
    emiListingId: null,
  });
}

async function signIn(email: string) {
  await localAuthGateway.signIn({
    email,
    password: "DemoElevora!2026",
  });
}

function futureDate(offset = 7): string {
  return addDaysToDateString(getTodayInKolkata(), offset);
}

function bookingInput(overrides: Record<string, unknown> = {}) {
  return {
    userId: CUSTOMER_A.id,
    customerName: "Aarav Demo",
    email: CUSTOMER_A.email,
    phone: "+91 90000 00001",
    propertyId: PROPERTY_ID,
    propertyTitle: "The Aurum Sky Residences · 1204",
    preferredDate: futureDate(),
    timeSlot: "11:00" as const,
    visitors: 2,
    visitType: "physical" as const,
    message: "Please show the corner residence.",
    ...overrides,
  };
}

describe("booking schedule (Asia/Kolkata)", () => {
  it("rejects invalid, same-day and past dates", () => {
    expect(isBookableDate("not-a-date")).toBe(false);
    expect(isBookableDate(getTodayInKolkata())).toBe(false);
    expect(isBookableDate(addDaysToDateString(getTodayInKolkata(), -1))).toBe(
      false,
    );
    expect(isBookableDate(getEarliestBookableDate())).toBe(true);
    expect(isBookableDate(getLatestBookableDate())).toBe(true);
    expect(
      isBookableDate(addDaysToDateString(getLatestBookableDate(), 1)),
    ).toBe(false);
  });
});

describe("local booking lifecycle", () => {
  beforeEach(async () => {
    clearStorage();
    await signIn(CUSTOMER_A.email);
  });

  it("books a future slot, rejects duplicates and enforces capacity", () => {
    const first = createLocalBooking(bookingInput());
    expect(first.ok).toBe(true);
    expect(first.booking?.reference).toMatch(/^ELV-B-/);
    expect(first.booking?.status).toBe("requested");

    const duplicate = createLocalBooking(bookingInput());
    expect(duplicate.ok).toBe(false);
    expect(duplicate.error).toMatch(/already have an active booking/i);

    const otherCustomers = [CUSTOMER_B.id, ADMIN.id];
    for (const userId of otherCustomers) {
      const result = createLocalBooking(
        bookingInput({ userId, email: `${userId}@example.com` }),
      );
      expect(result.ok).toBe(true);
    }

    const availability = getLocalSlotAvailability(
      PROPERTY_ID,
      futureDate(),
    );
    const slot = availability.find((item) => item.timeSlot === "11:00")!;
    expect(slot.booked).toBe(3);
    expect(slot.available).toBe(0);

    const full = createLocalBooking(
      bookingInput({ userId: "demo-overflow", email: "overflow@example.com" }),
    );
    expect(full.ok).toBe(false);
    expect(full.error).toMatch(/full/i);
  });

  it("reschedules and cancels, freeing the slot", () => {
    const created = createLocalBooking(bookingInput());
    const booking = created.booking!;
    const newDate = futureDate(9);

    const rescheduled = rescheduleLocalBooking(
      CUSTOMER_A.id,
      booking.id,
      newDate,
      "15:00",
    );
    expect(rescheduled.ok).toBe(true);
    expect(rescheduled.booking?.status).toBe("rescheduled");
    expect(rescheduled.booking?.rescheduledFrom).toEqual({
      date: futureDate(),
      timeSlot: "11:00",
    });

    const cancelled = cancelLocalBooking(CUSTOMER_A.id, booking.id);
    expect(cancelled.ok).toBe(true);
    expect(cancelled.booking?.status).toBe("cancelled");
    expect(cancelled.booking?.cancelledAt).not.toBeNull();

    const availability = getLocalSlotAvailability(PROPERTY_ID, newDate);
    expect(
      availability.find((slot) => slot.timeSlot === "15:00")?.available,
    ).toBe(3);
  });

  it("appears in customer account data and can be read by admin", async () => {
    const created = createLocalBooking(bookingInput());
    const account = await localAccountGateway.load(CUSTOMER_A.id);
    expect(account.bookings).toHaveLength(1);
    expect(account.bookings[0].reference).toBe(created.booking!.reference);

    const adminBookings = await localAdminGateway.listBookings();
    expect(adminBookings).toHaveLength(1);
    expect(adminBookings[0].id).toBe(created.booking!.id);

    await localAdminGateway.updateBookingStatus(
      created.booking!.id,
      "confirmed",
    );
    const updated = await localAccountGateway.load(CUSTOMER_A.id);
    expect(updated.bookings[0].status).toBe("confirmed");
  });
});

describe("admin CRUD and public synchronization", () => {
  beforeEach(() => {
    clearStorage();
  });

  it("creates, edits and deletes a property", async () => {
    const id = await localAdminGateway.saveProperty({
      slug: "admin-test-property",
      title: "Admin Test Residence",
      category: "luxury-apartment",
      status: "available",
      priceInr: 12_500_000,
      areaSqft: 1_500,
      bedrooms: 3,
      bathrooms: 2,
      locality: "Kokapet",
      postalCode: "500075",
      summary: "A demonstration admin-created property.",
      description: "Created in the admin dashboard and visible publicly.",
      imageSrc: "/images/hero-elevora.jpg",
      imageAlt: "Fictional admin property",
      constructionStatus: "ready-to-move",
      possessionLabel: "Ready to move",
    });

    expect(
      useAdminDataStore.getState().properties.some((item) => item.id === id),
    ).toBe(true);

    await localAdminGateway.saveProperty({
      id,
      slug: "admin-test-property",
      title: "Admin Test Residence Updated",
      category: "luxury-apartment",
      status: "available",
      priceInr: 13_500_000,
      areaSqft: 1_500,
      bedrooms: 3,
      bathrooms: 2,
      locality: "Kokapet",
      postalCode: "500075",
      summary: "Updated summary.",
      description: "Updated description.",
      imageSrc: "/images/hero-elevora.jpg",
      imageAlt: "Fictional admin property",
      constructionStatus: "ready-to-move",
      possessionLabel: "Ready to move",
    });

    const updated = useAdminDataStore
      .getState()
      .properties.find((item) => item.id === id)!;
    expect(updated.title).toBe("Admin Test Residence Updated");
    expect(updated.priceInr).toBe(13_500_000);

    await localAdminGateway.deleteProperty(id);
    expect(
      useAdminDataStore.getState().properties.some((item) => item.id === id),
    ).toBe(false);
  });

  it("changes apartment availability and reflects public state", () => {
    const unit = getInventoryUnitById("A-12-03")!;
    expect(unit.status).not.toBe("sold");

    const { setApartmentStatus } = useAdminDataStore.getState();
    setApartmentStatus("A-12-03", "sold");
    const updated = useAdminDataStore
      .getState()
      .inventoryUnits.find((item) => item.id === "A-12-03")!;
    expect(updated.status).toBe("sold");
    expect(AVAILABILITY_LABELS[updated.status]).toBe("Sold");
  });

  it("creates and deletes a project", async () => {
    const id = await localAdminGateway.saveProject({
      slug: "admin-test-project",
      name: "Admin Test Project",
      category: "gated-community",
      status: "planned",
      locality: "Mokila",
      summary: "A fictional admin-created project.",
      imageSrc: "/images/hero-elevora.jpg",
      imageAlt: "Fictional admin project",
    });
    expect(
      useAdminDataStore.getState().projects.some((item) => item.id === id),
    ).toBe(true);

    await localAdminGateway.deleteProject(id);
    expect(
      useAdminDataStore.getState().projects.some((item) => item.id === id),
    ).toBe(false);
  });
});

describe("admin UI", () => {
  beforeEach(() => {
    clearStorage();
  });

  it("renders bookings and apartments for admin management", async () => {
    createLocalBooking(bookingInput());
    render(<AdminBookings />);
    expect(
      await screen.findByText("The Aurum Sky Residences · 1204"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Confirmed/i }),
    ).toBeInTheDocument();

    render(<AdminApartments />);
    const search = screen.getByLabelText("Search apartments");
    await userEvent.type(search, "A-12-03");
    expect((await screen.findAllByText("A-12-03")).length).toBeGreaterThan(0);
    const soldButton = screen.getByRole("button", { name: "Sold" });
    await act(async () => {
      soldButton.click();
    });
    expect(
      useAdminDataStore
        .getState()
        .inventoryUnits.find((unit) => unit.id === "A-12-03")?.status,
    ).toBe("sold");
  });
});
