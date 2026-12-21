import type { Metadata } from "next";

import { DashboardBookings } from "@/components/dashboard/dashboard-bookings";

export const metadata: Metadata = {
  title: "Scheduled Visits",
  description:
    "Your Elevora scheduled property visits. Live booking opens in Phase 09.",
};

export default function DashboardBookingsPage() {
  return <DashboardBookings />;
}
