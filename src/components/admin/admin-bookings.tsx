"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  AdminEmpty,
  AdminPageHeader,
  AdminPagination,
  AdminSearch,
} from "@/components/admin/admin-primitives";
import { getAdminGateway } from "@/services/admin";
import { BOOKING_STATUS_LABELS } from "@/constants/booking";
import {
  formatBookingDate,
  formatBookingSlot,
} from "@/lib/booking-schedule";
import { formatReceiptDate } from "@/lib/local-receipts";
import type { Booking } from "@/types/booking";

const PAGE_SIZE = 8;
const STATUS_OPTIONS: Booking["status"][] = [
  "requested",
  "confirmed",
  "rescheduled",
  "completed",
  "cancelled",
];

export function AdminBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await getAdminGateway().listBookings();
      setBookings(rows);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const handle = window.setTimeout(() => void load(), 0);
    window.addEventListener("elevora:bookings-changed", load);
    return () => {
      window.clearTimeout(handle);
      window.removeEventListener("elevora:bookings-changed", load);
    };
  }, [load]);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return bookings.filter((booking) => {
      if (status !== "all" && booking.status !== status) return false;
      if (!search) return true;
      return `${booking.reference} ${booking.customerName} ${booking.email} ${booking.propertyTitle} ${booking.id}`
        .toLowerCase()
        .includes(search);
    });
  }, [bookings, query, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const changeStatus = async (
    booking: Booking,
    nextStatus: Booking["status"],
  ) => {
    await getAdminGateway().updateBookingStatus(booking.id, nextStatus);
    setMessage(
      `${booking.reference} marked ${BOOKING_STATUS_LABELS[nextStatus]}. The customer booking history now reflects this status.`,
    );
    await load();
  };

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Booking management"
        title="Visits and appointments."
        description="Review every demonstration booking and update its status. Status changes synchronize with the customer dashboard."
      />

      {message ? (
        <p role="status" className="border border-champagne/50 bg-champagne/10 px-5 py-4 text-sm text-charcoal">
          {message}
        </p>
      ) : null}

      <div className="grid gap-4 border border-midnight/12 bg-white p-5 sm:grid-cols-[1fr_220px]">
        <AdminSearch
          value={query}
          onChange={(value) => {
            setQuery(value);
            setPage(1);
          }}
          placeholder="Search reference, customer, email or property"
          label="Search bookings"
        />
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          aria-label="Filter bookings by status"
          className="h-12 border border-midnight/20 bg-white px-4 font-sans text-sm"
        >
          <option value="all">All statuses</option>
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {BOOKING_STATUS_LABELS[option]}
            </option>
          ))}
        </select>
      </div>

      <div className="border border-midnight/12 bg-white">
        {loading ? (
          <div className="h-72 animate-pulse bg-midnight/[0.03]" />
        ) : pageItems.length === 0 ? (
          <AdminEmpty
            title="No bookings found"
            description="Visit requests will appear here as soon as customers book a slot."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] border-collapse text-left">
              <thead>
                <tr className="border-b border-midnight/10 bg-[#f8f5ef]">
                  {[
                    "Reference",
                    "Customer",
                    "Property",
                    "Visit",
                    "Type",
                    "Status",
                    "Update",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-5 py-4 font-sans text-[9px] uppercase tracking-[0.2em] text-stone"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageItems.map((booking) => (
                  <tr
                    key={booking.id}
                    className="border-b border-midnight/10 align-top"
                  >
                    <td className="px-5 py-4">
                      <p className="font-mono text-xs text-midnight">
                        {booking.reference}
                      </p>
                      <p className="mt-1 text-[10px] text-stone">
                        {formatReceiptDate(booking.createdAt)}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm text-midnight">
                        {booking.customerName}
                      </p>
                      <p className="mt-1 text-xs text-charcoal/60">
                        {booking.email}
                      </p>
                      <p className="mt-1 text-xs text-charcoal/60">
                        {booking.phone}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-display text-xl text-midnight">
                        {booking.propertyTitle}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-stone">
                        {booking.propertyId}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-charcoal/70">
                      {formatBookingDate(booking.preferredDate)}
                      <span className="mt-1 block text-stone">
                        {formatBookingSlot(booking.timeSlot)} · {booking.visitors} visitor{booking.visitors === 1 ? "" : "s"}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-charcoal/70">
                      {booking.visitType === "physical" ? "Physical" : "Virtual"}
                    </td>
                    <td className="px-5 py-4">
                      <span className="border border-midnight/15 px-2.5 py-1 text-[9px] uppercase tracking-[0.16em] text-charcoal/70">
                        {BOOKING_STATUS_LABELS[booking.status]}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {STATUS_OPTIONS.map((option) => (
                          <button
                            key={option}
                            type="button"
                            onClick={() => void changeStatus(booking, option)}
                            className="border border-midnight/15 px-2.5 py-1.5 font-sans text-[8px] font-semibold uppercase tracking-[0.14em] text-charcoal/65 transition-colors hover:border-champagne"
                          >
                            {BOOKING_STATUS_LABELS[option]}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <AdminPagination
          page={currentPage}
          totalPages={totalPages}
          totalItems={filtered.length}
          onChange={setPage}
        />
      </div>
    </div>
  );
}

export default AdminBookings;