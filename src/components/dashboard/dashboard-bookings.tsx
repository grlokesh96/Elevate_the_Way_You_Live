"use client";

import Link from "next/link";
import { CalendarDays, ArrowRight, RotateCcw, XCircle, Clock3 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import {
  DashboardSection,
  DashboardSkeleton,
  EmptyState,
} from "@/components/dashboard/dashboard-primitives";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth/auth-provider";
import { useAccountData } from "@/hooks/use-account-data";
import { getAccountGateway } from "@/services/account";
import {
  BOOKING_STATUS_LABELS,
  TIME_SLOTS,
} from "@/constants/booking";
import {
  formatBookingDate,
  formatBookingSlot,
  getEarliestBookableDate,
  getLatestBookableDate,
} from "@/lib/booking-schedule";
import { formatReceiptDate } from "@/lib/local-receipts";
import type { AccountBooking } from "@/types/auth";
import type { TimeSlotId } from "@/types/booking";

function dateOptions(): string[] {
  const start = getEarliestBookableDate();
  const end = getLatestBookableDate();
  const dates: string[] = [];
  let current = start;
  while (current <= end) {
    const [year, month, day] = current.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day, 12));
    if (date.getUTCDay() !== 0) dates.push(current);
    const next = new Date(Date.UTC(year, month - 1, day + 1, 12));
    current = `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-${String(next.getUTCDate()).padStart(2, "0")}`;
  }
  return dates;
}

export function DashboardBookings() {
  const { session, mode } = useAuth();
  const { data, loading, error, reload } = useAccountData();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [newDate, setNewDate] = useState(getEarliestBookableDate());
  const [newSlot, setNewSlot] = useState<TimeSlotId>("11:00");

  const reloadBookings = useCallback(async () => {
    await reload();
  }, [reload]);

  useEffect(() => {
    if (!session) return;
    const handle = () => void reloadBookings();
    window.addEventListener("elevora:bookings-changed", handle);
    return () => window.removeEventListener("elevora:bookings-changed", handle);
  }, [reloadBookings, session]);

  if (loading) return <DashboardSkeleton label="Loading scheduled visits" />;
  if (error) {
    return (
      <div role="alert" className="border border-[#9b4d45]/30 bg-[#9b4d45]/10 px-6 py-5 text-sm text-[#7c3b34]">
        {error}
      </div>
    );
  }
  if (!data) return null;

  const cancelBooking = async (booking: AccountBooking) => {
    if (!session) return;
    setActionError("");
    setActionMessage("");
    setActiveId(booking.id);
    try {
      const result = await getAccountGateway().cancelBooking(
        session.user.id,
        booking.id,
      );
      if (!result.ok) {
        setActionError(result.error ?? "Unable to cancel booking.");
      } else {
        setActionMessage(result.message ?? "Booking cancelled.");
        await reloadBookings();
      }
    } finally {
      setActiveId(null);
    }
  };

  const reschedule = async (booking: AccountBooking) => {
    if (!session) return;
    setActionError("");
    setActionMessage("");
    setActiveId(booking.id);
    try {
      const result = await getAccountGateway().rescheduleBooking(
        session.user.id,
        booking.id,
        newDate,
        newSlot,
      );
      if (!result.ok) {
        setActionError(result.error ?? "Unable to reschedule booking.");
      } else {
        setActionMessage(result.message ?? "Booking rescheduled.");
        setRescheduleId(null);
        await reloadBookings();
      }
    } finally {
      setActiveId(null);
    }
  };

  const activeBookings = data.bookings.filter(
    (booking) => booking.status !== "cancelled",
  );
  const pastBookings = data.bookings.filter(
    (booking) => booking.status === "cancelled" || booking.status === "completed",
  );

  const renderBooking = (booking: AccountBooking) => {
    const isCancelled = booking.status === "cancelled";
    const isCompleted = booking.status === "completed";
    return (
      <li key={booking.id} className="border-b border-midnight/10 pb-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-sans text-[9px] font-semibold uppercase tracking-[0.22em] text-stone">
                {booking.reference}
              </span>
              <span
                className={`border px-2.5 py-1 font-sans text-[8px] font-semibold uppercase tracking-[0.18em] ${
                  isCancelled
                    ? "border-stone/40 text-stone"
                    : isCompleted
                      ? "border-[#5f7d5a]/50 text-[#5f7d5a]"
                      : "border-champagne/50 text-charcoal"
                }`}
              >
                {BOOKING_STATUS_LABELS[booking.status]}
              </span>
              <span className="border border-midnight/15 px-2.5 py-1 font-sans text-[8px] font-semibold uppercase tracking-[0.18em] text-charcoal/65">
                {booking.visitType === "physical" ? "Physical" : "Virtual"}
              </span>
            </div>
            <p className="mt-3 font-display text-3xl text-midnight">
              {booking.propertyTitle}
            </p>
            <p className="mt-2 flex items-center gap-2 text-sm text-charcoal/70">
              <CalendarDays aria-hidden="true" className="h-4 w-4 text-champagne" />
              {formatBookingDate(booking.preferredDate)}
            </p>
            <p className="mt-2 flex items-center gap-2 text-sm text-charcoal/70">
              <Clock3 aria-hidden="true" className="h-4 w-4 text-champagne" />
              {formatBookingSlot(booking.timeSlot as TimeSlotId)} · Asia/Kolkata · {booking.visitors} visitor{booking.visitors === 1 ? "" : "s"}
            </p>
            <p className="mt-2 text-xs text-stone">
              Requested {formatReceiptDate(booking.createdAt)}
            </p>
          </div>

          {!isCancelled && !isCompleted ? (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-midnight/25 text-midnight hover:border-champagne"
                onClick={() => {
                  setRescheduleId(
                    rescheduleId === booking.id ? null : booking.id,
                  );
                  setNewDate(booking.preferredDate);
                  setNewSlot(booking.timeSlot as TimeSlotId);
                }}
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                Reschedule
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-midnight/25 text-midnight hover:border-[#9b4d45]"
                disabled={activeId === booking.id}
                onClick={() => void cancelBooking(booking)}
              >
                <XCircle aria-hidden="true" className="h-3.5 w-3.5" />
                Cancel
              </Button>
            </div>
          ) : null}
        </div>

        {rescheduleId === booking.id ? (
          <div className="mt-5 border border-midnight/15 bg-[#faf8f3] p-5">
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-stone">
              Reschedule booking
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-xs text-charcoal/70">
                New date
                <select
                  value={newDate}
                  onChange={(event) => setNewDate(event.target.value)}
                  className="mt-2 h-11 w-full border border-midnight/20 bg-white px-3 text-sm text-midnight"
                >
                  {dateOptions().map((date) => (
                    <option key={date} value={date}>
                      {formatBookingDate(date)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-charcoal/70">
                New time slot
                <select
                  value={newSlot}
                  onChange={(event) =>
                    setNewSlot(event.target.value as TimeSlotId)
                  }
                  className="mt-2 h-11 w-full border border-midnight/20 bg-white px-3 text-sm text-midnight"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot.id} value={slot.id}>
                      {slot.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button
                type="button"
                variant="dark"
                size="sm"
                disabled={activeId === booking.id}
                onClick={() => void reschedule(booking)}
              >
                Confirm reschedule
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-midnight/25 text-midnight hover:border-champagne"
                onClick={() => setRescheduleId(null)}
              >
                Keep current time
              </Button>
            </div>
          </div>
        ) : null}
      </li>
    );
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-stone">
          Scheduled visits
        </p>
        <h1 className="mt-3 font-display text-4xl text-midnight sm:text-5xl">
          Your property visits.
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-charcoal/65">
          Book, reschedule and cancel demonstration visits. Times are handled in
          Asia/Kolkata. {mode === "local"
            ? "Local bookings stay on this device and no message is sent."
            : "Bookings are saved to your account; no external message is sent."}
        </p>
      </div>

      {actionMessage ? (
        <p role="status" className="border border-champagne/50 bg-champagne/10 px-5 py-4 text-sm text-charcoal">
          {actionMessage}
        </p>
      ) : null}
      {actionError ? (
        <p role="alert" className="border border-[#9b4d45]/40 bg-[#9b4d45]/10 px-5 py-4 text-sm text-[#7c3b34]">
          {actionError}
        </p>
      ) : null}

      <DashboardSection
        eyebrow="Upcoming"
        title="Active bookings"
        description="Reschedule or cancel before the appointment. Slot capacity is enforced when the booking is written."
        action={
          <Button asChild variant="dark" size="sm">
            <Link href="/schedule-visit">
              Book a visit
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </Button>
        }
      >
        {activeBookings.length === 0 ? (
          <EmptyState
            icon={<CalendarDays aria-hidden="true" className="h-6 w-6" />}
            title="No scheduled visits yet"
            description="Choose a fictional property and an available time slot. Your booking will appear here immediately."
            action={
              <Button asChild variant="dark">
                <Link href="/schedule-visit">Schedule a visit</Link>
              </Button>
            }
          />
        ) : (
          <ul className="space-y-6">{activeBookings.map(renderBooking)}</ul>
        )}
      </DashboardSection>

      <DashboardSection
        eyebrow="History"
        title="Cancelled and completed visits"
      >
        {pastBookings.length === 0 ? (
          <EmptyState
            icon={<CalendarDays aria-hidden="true" className="h-6 w-6" />}
            title="No past bookings"
            description="Cancelled or completed visits will be kept here for your records."
          />
        ) : (
          <ul className="space-y-6">{pastBookings.map(renderBooking)}</ul>
        )}
      </DashboardSection>
    </div>
  );
}

export default DashboardBookings;
