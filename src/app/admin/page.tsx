import type { Metadata } from "next";

import { AdminDashboard } from "@/components/admin/admin-dashboard";

export const metadata: Metadata = {
  title: "Admin Overview",
  description: "Elevora portfolio, inventory, booking and enquiry metrics.",
};

export default function AdminPage() {
  return <AdminDashboard />;
}
