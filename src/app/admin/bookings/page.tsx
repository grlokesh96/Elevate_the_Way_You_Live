import type { Metadata } from "next";

import { AdminBookings } from "@/components/admin/admin-bookings";

export const metadata: Metadata = {
  title: "Admin Bookings",
  description: "Manage demonstration site visit bookings and appointments.",
};

export default function AdminBookingsPage() {
  return <AdminBookings />;
}
