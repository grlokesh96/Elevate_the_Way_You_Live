import type { Metadata } from "next";

import { AdminProjects } from "@/components/admin/admin-projects";

export const metadata: Metadata = {
  title: "Admin Projects",
  description: "Manage fictional Elevora projects and masterplans.",
};

export default function AdminProjectsPage() {
  return <AdminProjects />;
}
