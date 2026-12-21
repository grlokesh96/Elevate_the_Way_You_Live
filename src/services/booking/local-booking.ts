import type {
  AccountData,
  Booking,
  BookingInput,
  BookingResult,
  SlotAvailability,
  TimeSlotId,
} from "@/types";
import {
  BOOKING_SLOT_CAPACITY,
  TIME_SLOTS,
} from "@/constants/booking";
import {
  getBookingReference,
  getBookingSlotKey,
  getAvailableTimeSlots,
  isBookableDate,
  isPastTimeSlot,
} from "@/lib/booking-schedule";

const BOOKING_STORAGE_KEY = "elevora-demo-bookings";
const BOOKING_EVENT = "elevora:bookings-changed";

function readAllBookings(): Booking[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = window.localStorage.getItem(BOOKING_STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored) as { bookings?: Booking[] };
    return Array.isArray(parsed.bookings) ? parsed.bookings : [];
  } catch {
    return [];
  }
}

function writeAllBookings(bookings: Booking[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      BOOKING_STORAGE_KEY,
      JSON.stringify({ bookings }),
    );
    window.dispatchEvent(new Event(BOOKING_EVENT));
  } catch {
    // Booking remains available in memory for the current session.
  }
}

function nextId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `booking-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function isActive(booking: Booking): boolean {
  return booking.status !== "cancelled";
}

export function getLocalBookings(): Booking[] {
  return readAllBookings();
}

export function subscribeToLocalBookings(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(BOOKING_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(BOOKING_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function getLocalSlotAvailability(
  propertyId: string,
  date: string,
): SlotAvailability[] {
  const bookings = readAllBookings();
  const bookableSlots = getAvailableTimeSlots(date);

  return TIME_SLOTS.map((slot) => {
    const booked = bookings.filter(
      (booking) =>
        booking.propertyId === propertyId &&
        booking.preferredDate === date &&
        booking.timeSlot === slot.id &&
        isActive(booking),
    ).length;
    const isPast = isPastTimeSlot(date, slot.id);
    const isClosed = !bookableSlots.includes(slot.id);
    return {
      date,
      timeSlot: slot.id,
      capacity: BOOKING_SLOT_CAPACITY,
      booked,
      available: isClosed ? 0 : Math.max(0, BOOKING_SLOT_CAPACITY - booked),
      isPast,
      isClosed,
    };
  });
}

export function createLocalBooking(input: BookingInput): BookingResult {
  if (!isBookableDate(input.preferredDate)) {
    return {
      ok: false,
      error:
        "Choose a future date within the next 90 days. Same-day visits are not available.",
    };
  }

  if (!getAvailableTimeSlots(input.preferredDate).includes(input.timeSlot)) {
    return {
      ok: false,
      error:
        "That time slot is not available. Choose another date or time in Asia/Kolkata.",
    };
  }

  if (input.visitors < 1 || input.visitors > 4) {
    return {
      ok: false,
      error: "The number of visitors must be between 1 and 4.",
    };
  }

  const bookings = readAllBookings();
  const slotKey = getBookingSlotKey(
    input.userId,
    input.propertyId,
    input.preferredDate,
    input.timeSlot,
  );

  const duplicate = bookings.find(
    (booking) =>
      isActive(booking) &&
      getBookingSlotKey(
        booking.userId,
        booking.propertyId,
        booking.preferredDate,
        booking.timeSlot,
      ) === slotKey,
  );
  if (duplicate) {
    return {
      ok: false,
      error:
        "You already have an active booking for this property and time slot. Reschedule or cancel it first.",
    };
  }

  const activeInSlot = bookings.filter(
    (booking) =>
      booking.propertyId === input.propertyId &&
      booking.preferredDate === input.preferredDate &&
      booking.timeSlot === input.timeSlot &&
      isActive(booking),
  ).length;

  if (activeInSlot >= BOOKING_SLOT_CAPACITY) {
    return {
      ok: false,
      error:
        "This time slot is now full. Please choose another slot in Asia/Kolkata.",
    };
  }

  const id = nextId();
  const now = new Date().toISOString();
  const booking: Booking = {
    id,
    reference: getBookingReference(id),
    userId: input.userId,
    customerName: input.customerName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    propertyId: input.propertyId,
    propertyTitle: input.propertyTitle,
    preferredDate: input.preferredDate,
    timeSlot: input.timeSlot,
    visitors: input.visitors,
    visitType: input.visitType,
    message: input.message.trim(),
    status: "requested",
    createdAt: now,
    updatedAt: now,
    cancelledAt: null,
    rescheduledFrom: null,
  };

  writeAllBookings([...bookings, booking]);
  return {
    ok: true,
    booking,
    message:
      "Visit booked locally. No message or appointment was sent to an agent.",
  };
}

export function rescheduleLocalBooking(
  userId: string,
  bookingId: string,
  preferredDate: string,
  timeSlot: TimeSlotId,
): BookingResult {
  if (!isBookableDate(preferredDate)) {
    return {
      ok: false,
      error:
        "Choose a future date within the next 90 days for the rescheduled visit.",
    };
  }
  if (!getAvailableTimeSlots(preferredDate).includes(timeSlot)) {
    return {
      ok: false,
      error: "That time slot is not available for rescheduling.",
    };
  }

  const bookings = readAllBookings();
  const booking = bookings.find(
    (item) => item.id === bookingId && item.userId === userId,
  );
  if (!booking) {
    return { ok: false, error: "Booking not found for this profile." };
  }
  if (booking.status === "cancelled") {
    return {
      ok: false,
      error: "A cancelled booking cannot be rescheduled. Create a new booking.",
    };
  }

  const duplicate = bookings.find(
    (item) =>
      item.id !== bookingId &&
      item.userId === userId &&
      item.propertyId === booking.propertyId &&
      item.preferredDate === preferredDate &&
      item.timeSlot === timeSlot &&
      isActive(item),
  );
  if (duplicate) {
    return {
      ok: false,
      error: "You already have another active booking for that property and slot.",
    };
  }

  const activeInSlot = bookings.filter(
    (item) =>
      item.id !== bookingId &&
      item.propertyId === booking.propertyId &&
      item.preferredDate === preferredDate &&
      item.timeSlot === timeSlot &&
      isActive(item),
  ).length;
  if (activeInSlot >= BOOKING_SLOT_CAPACITY) {
    return {
      ok: false,
      error: "The requested reschedule slot is full. Choose another time.",
    };
  }

  const updated: Booking = {
    ...booking,
    preferredDate,
    timeSlot,
    status: "rescheduled",
    updatedAt: new Date().toISOString(),
    rescheduledFrom: {
      date: booking.preferredDate,
      timeSlot: booking.timeSlot,
    },
  };

  writeAllBookings(
    bookings.map((item) => (item.id === bookingId ? updated : item)),
  );
  return {
    ok: true,
    booking: updated,
    message: "Visit rescheduled locally. No message was sent to an agent.",
  };
}

export function cancelLocalBooking(
  userId: string,
  bookingId: string,
): BookingResult {
  const bookings = readAllBookings();
  const booking = bookings.find(
    (item) => item.id === bookingId && item.userId === userId,
  );
  if (!booking) {
    return { ok: false, error: "Booking not found for this profile." };
  }
  if (booking.status === "cancelled") {
    return { ok: false, error: "This booking is already cancelled." };
  }

  const cancelled: Booking = {
    ...booking,
    status: "cancelled",
    updatedAt: new Date().toISOString(),
    cancelledAt: new Date().toISOString(),
  };
  writeAllBookings(
    bookings.map((item) => (item.id === bookingId ? cancelled : item)),
  );
  return {
    ok: true,
    booking: cancelled,
    message: "Visit cancelled locally. No message was sent to an agent.",
  };
}

export function toAccountBookings(userId: string): AccountData["bookings"] {
  return readAllBookings()
    .filter((booking) => booking.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((booking) => ({
      id: booking.id,
      reference: booking.reference,
      propertyId: booking.propertyId,
      propertyTitle: booking.propertyTitle,
      preferredDate: booking.preferredDate,
      timeSlot: booking.timeSlot,
      visitors: booking.visitors,
      visitType: booking.visitType,
      status: booking.status,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
      cancelledAt: booking.cancelledAt,
    }));
}