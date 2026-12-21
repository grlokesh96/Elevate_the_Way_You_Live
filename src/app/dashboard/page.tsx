import type { Metadata } from "next";

import { DashboardOverview } from "@/components/dashboard/dashboard-overview";

export const metadata: Metadata = {
  title: "Overview",
  description:
    "Your saved properties, comparisons, interior configurations, EMI estimates and recent activity.",
};

export default function DashboardPage() {
  return <DashboardOverview />;
}
