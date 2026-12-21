import type { Metadata } from "next";

import { AdminProperties } from "@/components/admin/admin-properties";

export const metadata: Metadata = {
  title: "Admin Properties",
  description: "Manage fictional Elevora property listings.",
};

export default function AdminPropertiesPage() {
  return <AdminProperties />;
}
