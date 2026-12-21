import {
  BOOKING_HORIZON_DAYS,
  BOOKING_LEAD_DAYS,
  BOOKING_TIMEZONE,
  TIME_SLOTS,
} from "@/constants/booking";
import type { TimeSlotId } from "@/types/booking";

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  weekday: number;
}

export function getZonedParts(date: Date, timeZone = BOOKING_TIMEZONE): ZonedParts {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    weekday: "short",
  }).formatToParts(date);

  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);
  const weekdayLabel = parts.find((part) => part.type === "weekday")?.value;
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour") % 24,
    minute: get("minute"),
    weekday: weekdayMap[weekdayLabel ?? "Sun"] ?? 0,
  };
}

/** Formats a date as YYYY-MM-DD in Asia/Kolkata. */
export function toKolkataDateString(date: Date): string {
  const parts = getZonedParts(date);
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(
    parts.day,
  ).padStart(2, "0")}`;
}

export function addDaysToDateString(dateString: string, days: number): string {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days, 12));
  return toKolkataDateString(date);
}

export function compareDateStrings(a: string, b: string): number {
  return a.localeCompare(b);
}

export function getTodayInKolkata(now = new Date()): string {
  return toKolkataDateString(now);
}

export function getEarliestBookableDate(now = new Date()): string {
  return addDaysToDateString(getTodayInKolkata(now), BOOKING_LEAD_DAYS);
}

export function getLatestBookableDate(now = new Date()): string {
  return addDaysToDateString(getTodayInKolkata(now), BOOKING_HORIZON_DAYS);
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function isBookableDate(value: string, now = new Date()): boolean {
  if (!isValidDateString(value)) return false;
  const earliest = getEarliestBookableDate(now);
  const latest = getLatestBookableDate(now);
  return (
    compareDateStrings(value, earliest) >= 0 &&
    compareDateStrings(value, latest) <= 0
  );
}

export function isSunday(dateString: string): boolean {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  return date.getUTCDay() === 0;
}

export function isPastTimeSlot(
  dateString: string,
  timeSlot: TimeSlotId,
  now = new Date(),
): boolean {
  const today = getTodayInKolkata(now);
  if (dateString < today) return true;
  if (dateString > today) return false;

  const parts = getZonedParts(now);
  const [slotHour, slotMinute] = timeSlot.split(":").map(Number);
  return (
    parts.hour > slotHour ||
    (parts.hour === slotHour && parts.minute >= slotMinute)
  );
}

export function formatBookingDate(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: BOOKING_TIMEZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatBookingSlot(timeSlot: TimeSlotId): string {
  return TIME_SLOTS.find((slot) => slot.id === timeSlot)?.label ?? timeSlot;
}

export function getAvailableTimeSlots(
  dateString: string,
  now = new Date(),
): TimeSlotId[] {
  if (!isBookableDate(dateString, now) || isSunday(dateString)) return [];
  return TIME_SLOTS.map((slot) => slot.id).filter(
    (slot) => !isPastTimeSlot(dateString, slot, now),
  );
}

export function formatKolkataTimestamp(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: BOOKING_TIMEZONE,
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/** Stable deduplication key for a user's active booking in a slot. */
export function getBookingSlotKey(
  userId: string,
  propertyId: string,
  date: string,
  timeSlot: TimeSlotId,
): string {
  return `${userId}:${propertyId}:${date}:${timeSlot}`;
}

export function getBookingReference(bookingId: string): string {
  const date = new Date();
  const stamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(
    2,
    "0",
  )}${String(date.getDate()).padStart(2, "0")}`;
  return `ELV-B-${stamp}-${bookingId.replace(/[^a-z0-9]/gi, "").slice(-6).toUpperCase()}`;
}

export { BOOKING_TIMEZONE as APPOINTMENT_TIMEZONE };