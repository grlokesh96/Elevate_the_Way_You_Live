import type { Metadata } from "next";

import { DashboardEnquiries } from "@/components/dashboard/dashboard-enquiries";

export const metadata: Metadata = {
  title: "Enquiries",
  description:
    "Your saved Elevora property and visit enquiries.",
};

export default function DashboardEnquiriesPage() {
  return <DashboardEnquiries />;
}
