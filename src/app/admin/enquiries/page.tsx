import type { Metadata } from "next";

import { AdminEnquiries } from "@/components/admin/admin-enquiries";

export const metadata: Metadata = {
  title: "Admin Enquiries",
  description: "Manage customer enquiries and leads.",
};

export default function AdminEnquiriesPage() {
  return <AdminEnquiries />;
}
