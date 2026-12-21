import type { Metadata } from "next";

import { AdminCustomers } from "@/components/admin/admin-customers";

export const metadata: Metadata = {
  title: "Admin Customers",
  description: "Review customer and demo profiles.",
};

export default function AdminCustomersPage() {
  return <AdminCustomers />;
}
