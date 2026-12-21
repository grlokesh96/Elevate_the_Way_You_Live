"use client";

import { useEffect, useMemo, useState } from "react";

import {
  AdminEmpty,
  AdminPageHeader,
  AdminPagination,
  AdminSearch,
} from "@/components/admin/admin-primitives";
import { getAdminGateway } from "@/services/admin";
import { formatReceiptDate } from "@/lib/local-receipts";
import type { AdminCustomerRow } from "@/services/admin/types";

const PAGE_SIZE = 8;

export function AdminCustomers() {
  const [customers, setCustomers] = useState<AdminCustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const rows = await getAdminGateway().listCustomers();
        if (!cancelled) setCustomers(rows);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return customers;
    return customers.filter((customer) =>
      `${customer.fullName} ${customer.email} ${customer.phone ?? ""}`
        .toLowerCase()
        .includes(search),
    );
  }, [customers, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Customer management"
        title="Profiles and leads."
        description="Local mode shows isolated demo profiles. Supabase mode shows profiles allowed by admin RLS policies."
      />

      <div className="border border-midnight/12 bg-white">
        <div className="grid gap-4 border-b border-midnight/10 p-5 sm:grid-cols-[1fr_auto] sm:items-center">
          <AdminSearch
            value={query}
            onChange={(value) => {
              setQuery(value);
              setPage(1);
            }}
            placeholder="Search name, email or phone"
            label="Search customers"
          />
          <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">
            {filtered.length} profiles
          </p>
        </div>

        {loading ? (
          <div className="h-72 animate-pulse bg-midnight/[0.03]" />
        ) : pageItems.length === 0 ? (
          <AdminEmpty
            title="No customers found"
            description="Registered profiles and demo users will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="border-b border-midnight/10 bg-[#f8f5ef]">
                  {[
                    "Customer",
                    "Role",
                    "Mode",
                    "Wishlist",
                    "Enquiries",
                    "Bookings",
                    "Joined",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-5 py-4 font-sans text-[9px] uppercase tracking-[0.2em] text-stone"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageItems.map((customer) => (
                  <tr
                    key={customer.id}
                    className="border-b border-midnight/10"
                  >
                    <td className="px-5 py-4">
                      <p className="text-sm text-midnight">
                        {customer.fullName}
                      </p>
                      <p className="mt-1 text-xs text-charcoal/60">
                        {customer.email}
                      </p>
                      {customer.phone ? (
                        <p className="mt-1 text-xs text-charcoal/60">
                          {customer.phone}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-5 py-4">
                      <span className="border border-midnight/15 px-2.5 py-1 font-sans text-[9px] uppercase tracking-[0.16em] text-charcoal/70">
                        {customer.role}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-charcoal/70">
                      {customer.isDemo ? "Local demo" : "Supabase"}
                    </td>
                    <td className="px-5 py-4 text-xs text-charcoal/70">
                      {customer.wishlist}
                    </td>
                    <td className="px-5 py-4 text-xs text-charcoal/70">
                      {customer.enquiries}
                    </td>
                    <td className="px-5 py-4 text-xs text-charcoal/70">
                      {customer.bookings}
                    </td>
                    <td className="px-5 py-4 text-xs text-charcoal/70">
                      {formatReceiptDate(customer.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <AdminPagination
          page={currentPage}
          totalPages={totalPages}
          totalItems={filtered.length}
          onChange={setPage}
        />
      </div>
    </div>
  );
}

export default AdminCustomers;