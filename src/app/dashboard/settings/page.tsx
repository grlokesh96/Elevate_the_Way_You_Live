import type { Metadata } from "next";

import { DashboardSettings } from "@/components/dashboard/dashboard-settings";

export const metadata: Metadata = {
  title: "Profile Settings",
  description:
    "Manage your Elevora profile, password and account data.",
};

export default function DashboardSettingsPage() {
  return <DashboardSettings />;
}
