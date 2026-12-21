import type {
  Booking,
  BookingInput,
  BookingResult,
  SlotAvailability,
  TimeSlotId,
} from "@/types/booking";
import { BOOKING_SLOT_CAPACITY, TIME_SLOTS } from "@/constants/booking";
import {
  getBookingReference,
  getAvailableTimeSlots,
  isBookableDate,
  isPastTimeSlot,
} from "@/lib/booking-schedule";
import { getSupabaseBrowserClient } from "@/services/auth/supabase-auth";

const ACTIVE_STATUSES = ["requested", "confirmed", "rescheduled"];

export async function getSupabaseSlotAvailability(
  propertyId: string,
  date: string,
): Promise<SlotAvailability[]> {
  const client = getSupabaseBrowserClient();
  const { data, error } = await client.rpc("get_slot_availability", {
    p_property_id: propertyId,
    p_date: date,
  });

  if (error) {
    // If the RPC has not been applied yet, capacity is still enforced by the
    // database trigger at write time; treat all slots as provisionally open.
    const bookableSlots = getAvailableTimeSlots(date);
    return TIME_SLOTS.map((slot) => ({
      date,
      timeSlot: slot.id,
      capacity: BOOKING_SLOT_CAPACITY,
      booked: 0,
      available: bookableSlots.includes(slot.id)
        ? BOOKING_SLOT_CAPACITY
        : 0,
      isPast: isPastTimeSlot(date, slot.id),
      isClosed: !bookableSlots.includes(slot.id),
    }));
  }

  const rows = (data ?? []) as { time_slot: string; booked: number }[];
  const bookableSlots = getAvailableTimeSlots(date);

  return TIME_SLOTS.map((slot) => {
    const booked = Number(
      rows.find((row) => row.time_slot === slot.id)?.booked ?? 0,
    );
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

function mapBooking(row: Record<string, unknown>): Booking {
  return {
    id: String(row.id),
    reference: String(row.reference),
    userId: String(row.user_id),
    customerName: String(row.customer_name),
    email: String(row.email),
    phone: String(row.phone),
    propertyId: String(row.property_id),
    propertyTitle: String(row.property_title),
    preferredDate: String(row.preferred_date),
    timeSlot: row.time_slot as TimeSlotId,
    visitors: Number(row.visitors),
    visitType: row.visit_type as Booking["visitType"],
    message: String(row.message ?? ""),
    status: row.status as Booking["status"],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    cancelledAt: (row.cancelled_at as string | null) ?? null,
    rescheduledFrom:
      row.rescheduled_from_date && row.rescheduled_from_slot
        ? {
            date: String(row.rescheduled_from_date),
            timeSlot: row.rescheduled_from_slot as TimeSlotId,
          }
        : null,
  };
}

export async function createSupabaseBooking(
  input: BookingInput,
): Promise<BookingResult> {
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
      error: "That time slot is not available. Choose another time.",
    };
  }

  const client = getSupabaseBrowserClient();
  const { data: duplicate } = await client
    .from("bookings")
    .select("id")
    .eq("user_id", input.userId)
    .eq("property_id", input.propertyId)
    .eq("preferred_date", input.preferredDate)
    .eq("time_slot", input.timeSlot)
    .in("status", ACTIVE_STATUSES)
    .maybeSingle();

  if (duplicate) {
    return {
      ok: false,
      error:
        "You already have an active booking for this property and time slot. Reschedule or cancel it first.",
    };
  }

  const availability = await getSupabaseSlotAvailability(
    input.propertyId,
    input.preferredDate,
  );
  const slot = availability.find((item) => item.timeSlot === input.timeSlot);
  if (!slot || slot.available <= 0) {
    return {
      ok: false,
      error: "This time slot is now full. Please choose another slot.",
    };
  }

  const id = crypto.randomUUID();
  const { data, error } = await client
    .from("bookings")
    .insert({
      id,
      reference: getBookingReference(id),
      user_id: input.userId,
      property_id: input.propertyId,
      property_title: input.propertyTitle,
      customer_name: input.customerName,
      email: input.email,
      phone: input.phone,
      preferred_date: input.preferredDate,
      time_slot: input.timeSlot,
      visitors: input.visitors,
      visit_type: input.visitType,
      message: input.message,
      status: "requested",
    })
    .select()
    .single();

  if (error || !data) {
    if (error?.code === "23505") {
      return {
        ok: false,
        error: "You already have an active booking for this property and slot.",
      };
    }
    if (error?.code === "23514") {
      return {
        ok: false,
        error: "This time slot is full. Please choose another slot.",
      };
    }
    return {
      ok: false,
      error: error?.message ?? "Unable to create the booking.",
    };
  }

  return {
    ok: true,
    booking: mapBooking(data as Record<string, unknown>),
    message: "Visit booked. A confirmation is available in your dashboard.",
  };
}

export async function rescheduleSupabaseBooking(
  userId: string,
  bookingId: string,
  preferredDate: string,
  timeSlot: TimeSlotId,
): Promise<BookingResult> {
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

  const client = getSupabaseBrowserClient();
  const { data: existing } = await client
    .from("bookings")
    .select("preferred_date, time_slot, property_id, status")
    .eq("id", bookingId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!existing) {
    return { ok: false, error: "Booking not found for this account." };
  }
  if (existing.status === "cancelled") {
    return {
      ok: false,
      error: "A cancelled booking cannot be rescheduled. Create a new booking.",
    };
  }

  const availability = await getSupabaseSlotAvailability(
    String(existing.property_id),
    preferredDate,
  );
  const slot = availability.find((item) => item.timeSlot === timeSlot);
  if (!slot || slot.available <= 0) {
    return {
      ok: false,
      error: "The requested reschedule slot is full. Choose another time.",
    };
  }

  const { data, error } = await client
    .from("bookings")
    .update({
      preferred_date: preferredDate,
      time_slot: timeSlot,
      status: "rescheduled",
      rescheduled_from_date: existing.preferred_date,
      rescheduled_from_slot: existing.time_slot,
      updated_at: new Date().toISOString(),
    })
    .eq("id", bookingId)
    .eq("user_id", userId)
    .select()
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "Unable to reschedule the booking.",
    };
  }

  return {
    ok: true,
    booking: mapBooking(data as Record<string, unknown>),
    message: "Visit rescheduled.",
  };
}

export async function cancelSupabaseBooking(
  userId: string,
  bookingId: string,
): Promise<BookingResult> {
  const client = getSupabaseBrowserClient();
  const { data, error } = await client
    .from("bookings")
    .update({
      status: "cancelled",
      cancelled_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", bookingId)
    .eq("user_id", userId)
    .neq("status", "cancelled")
    .select()
    .maybeSingle();

  if (error) {
    return { ok: false, error: error.message };
  }
  if (!data) {
    return {
      ok: false,
      error: "Booking not found or already cancelled.",
    };
  }

  return {
    ok: true,
    booking: mapBooking(data as Record<string, unknown>),
    message: "Visit cancelled.",
  };
}

export { mapBooking };
