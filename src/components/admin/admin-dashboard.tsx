"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  Home,
  Mail,
  Users,
  XCircle,
} from "lucide-react";

import {
  AdminEmpty,
  AdminPageHeader,
} from "@/components/admin/admin-primitives";
import { BarChart, DonutChart, LineChart } from "@/components/admin/admin-charts";
import { StatCard } from "@/components/dashboard/dashboard-primitives";
import { Button } from "@/components/ui/button";
import { getAdminGateway } from "@/services/admin";
import type { AdminDashboardData } from "@/services/admin/types";
import { formatBookingDate, formatBookingSlot } from "@/lib/booking-schedule";
import { formatReceiptDate } from "@/lib/local-receipts";
import { formatInrCrore } from "@/lib/utils";

export function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const result = await getAdminGateway().dashboard();
        if (!cancelled) setData(result);
      } catch (caught) {
        if (!cancelled) {
          setError(
            caught instanceof Error
              ? caught.message
              : "Unable to load admin metrics.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();

    const handleChange = () => void load();
    window.addEventListener("elevora:bookings-changed", handleChange);
    return () => {
      cancelled = true;
      window.removeEventListener("elevora:bookings-changed", handleChange);
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-12 w-72 animate-pulse bg-midnight/10" />
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="h-36 animate-pulse border border-midnight/10 bg-white"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div
        role="alert"
        className="border border-[#9b4d45]/30 bg-[#9b4d45]/10 px-6 py-5 text-sm text-[#7c3b34]"
      >
        {error || "Unable to load admin metrics."}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Admin overview"
        title="The Elevora portfolio at a glance."
        description="Live metrics from the demonstration inventory, bookings and enquiries. Local mode reads this browser; Supabase mode reads policy-protected tables."
        action={
          <Button asChild variant="dark">
            <Link href="/admin/properties">Manage properties</Link>
          </Button>
        }
      />

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total properties"
          value={data.totalProperties}
          detail="Fictional listings in the catalogue"
          href="/admin/properties"
        />
        <StatCard
          label="Available apartments"
          value={data.availableApartments}
          detail="Open inventory in the 3D explorer"
          href="/admin/apartments"
        />
        <StatCard
          label="Customer enquiries"
          value={data.customerEnquiries}
          detail="Local and account enquiries"
          href="/admin/enquiries"
        />
        <StatCard
          label="Scheduled visits"
          value={data.scheduledVisits}
          detail="Active visit requests"
          href="/admin/bookings"
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Sold apartments"
          value={data.soldApartments}
          detail="Marked sold in inventory"
          href="/admin/apartments"
        />
        <StatCard
          label="Reserved apartments"
          value={data.reservedApartments}
          detail="Marked reserved in inventory"
          href="/admin/apartments"
        />
        <StatCard
          label="Confirmed visits"
          value={data.confirmedVisits}
          detail="Confirmed bookings"
          href="/admin/bookings"
        />
        <StatCard
          label="Customers"
          value={data.customers}
          detail="Local demo profiles or Supabase users"
          href="/admin/customers"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <BarChart
          label="Apartment availability by tower"
          data={data.occupancyByTower.map((tower) => ({
            label: `Tower ${tower.tower}`,
            value: tower.available,
            color: "#c8a96b",
          }))}
        />
        <DonutChart
          label="Inventory status"
          segments={[
            {
              label: "Available",
              value: data.availableApartments,
              color: "#5f9f72",
            },
            {
              label: "Sold",
              value: data.soldApartments,
              color: "#b05252",
            },
            {
              label: "Reserved",
              value: data.reservedApartments,
              color: "#d39a45",
            },
            {
              label: "Unavailable",
              value: data.unavailableApartments,
              color: "#777777",
            },
          ]}
        />
      </div>

      <LineChart
        label="Active bookings by preferred date"
        data={data.bookingsByDay}
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="border border-midnight/12 bg-white">
          <div className="flex items-center justify-between border-b border-midnight/10 px-6 py-5">
            <h2 className="font-display text-2xl text-midnight">
              Recent bookings
            </h2>
            <Link
              href="/admin/bookings"
              className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-stone underline underline-offset-4 hover:text-midnight"
            >
              View all
            </Link>
          </div>
          {data.recentBookings.length === 0 ? (
            <AdminEmpty
              title="No bookings yet"
              description="Visit requests will appear here as soon as customers book a slot."
            />
          ) : (
            <ul>
              {data.recentBookings.map((booking) => (
                <li
                  key={booking.id}
                  className="flex items-start justify-between gap-4 border-b border-midnight/10 px-6 py-5 last:border-b-0"
                >
                  <div>
                    <p className="font-display text-xl text-midnight">
                      {booking.propertyTitle}
                    </p>
                    <p className="mt-1 text-xs text-charcoal/60">
                      {booking.customerName} · {formatBookingDate(booking.preferredDate)} · {formatBookingSlot(booking.timeSlot)}
                    </p>
                    <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-stone">
                      {booking.status}
                    </p>
                  </div>
                  <CalendarDays
                    aria-hidden="true"
                    className="h-5 w-5 shrink-0 text-champagne"
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="border border-midnight/12 bg-white">
          <div className="flex items-center justify-between border-b border-midnight/10 px-6 py-5">
            <h2 className="font-display text-2xl text-midnight">
              Recent enquiries
            </h2>
            <Link
              href="/admin/enquiries"
              className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-stone underline underline-offset-4 hover:text-midnight"
            >
              View all
            </Link>
          </div>
          {data.recentEnquiries.length === 0 ? (
            <AdminEmpty
              title="No enquiries yet"
              description="Property and visit enquiries will appear here."
            />
          ) : (
            <ul>
              {data.recentEnquiries.map((enquiry) => (
                <li
                  key={enquiry.id}
                  className="border-b border-midnight/10 px-6 py-5 last:border-b-0"
                >
                  <p className="text-sm text-midnight">{enquiry.summary}</p>
                  <p className="mt-1 text-xs text-charcoal/60">
                    {enquiry.name} · {enquiry.email}
                  </p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-stone">
                    {enquiry.status} · {formatReceiptDate(enquiry.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <div className="flex items-center gap-4 border border-midnight/12 bg-white p-6">
          <Building2 aria-hidden="true" className="h-7 w-7 text-champagne" />
          <div>
            <p className="font-display text-3xl text-midnight">
              {formatInrCrore(
                data.totalProperties > 0 ? 28_500_000 : 0,
              )}
            </p>
            <p className="text-xs text-charcoal/60">
              Sample starting price in the catalogue
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 border border-midnight/12 bg-white p-6">
          <CheckCircle2 aria-hidden="true" className="h-7 w-7 text-[#5f9f72]" />
          <div>
            <p className="font-display text-3xl text-midnight">
              {data.confirmedVisits}
            </p>
            <p className="text-xs text-charcoal/60">Confirmed visits</p>
          </div>
        </div>
        <div className="flex items-center gap-4 border border-midnight/12 bg-white p-6">
          <XCircle aria-hidden="true" className="h-7 w-7 text-[#b05252]" />
          <div>
            <p className="font-display text-3xl text-midnight">
              {data.cancelledVisits}
            </p>
            <p className="text-xs text-charcoal/60">Cancelled visits</p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 text-xs text-charcoal/55">
        <Home aria-hidden="true" className="h-4 w-4 text-champagne" />
        <Mail aria-hidden="true" className="h-4 w-4 text-champagne" />
        <Users aria-hidden="true" className="h-4 w-4 text-champagne" />
        All metrics use fictional demonstration data.
      </div>
    </div>
  );
}

export default AdminDashboard;