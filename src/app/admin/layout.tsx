import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import { getServerSession } from "@/lib/server/auth";

export const metadata: Metadata = {
  title: "Admin",
  description:
    "Elevora administration: properties, projects, apartments, bookings, enquiries and customers.",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getServerSession();
  if (!session) redirect("/login?next=/admin");
  if (session.role !== "admin") redirect("/dashboard");

  return <AdminShell>{children}</AdminShell>;
}
