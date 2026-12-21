import type { Metadata } from "next";

import { AdminApartments } from "@/components/admin/admin-apartments";

export const metadata: Metadata = {
  title: "Admin Apartments",
  description: "Manage apartment availability in the fictional inventory.",
};

export default function AdminApartmentsPage() {
  return <AdminApartments />;
}
