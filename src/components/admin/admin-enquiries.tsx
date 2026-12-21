"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  AdminEmpty,
  AdminPageHeader,
  AdminPagination,
  AdminSearch,
} from "@/components/admin/admin-primitives";
import { getAdminGateway } from "@/services/admin";
import { formatReceiptDate } from "@/lib/local-receipts";
import type { AccountEnquiry } from "@/types/auth";

const PAGE_SIZE = 8;
const STATUSES: AccountEnquiry["status"][] = [
  "local",
  "new",
  "in-progress",
  "closed",
];

const STATUS_LABELS: Record<AccountEnquiry["status"], string> = {
  local: "Local only",
  new: "New",
  "in-progress": "In progress",
  closed: "Closed",
};

export function AdminEnquiries() {
  const [enquiries, setEnquiries] = useState<AccountEnquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setEnquiries(await getAdminGateway().listEnquiries());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const handle = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(handle);
  }, [load]);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return enquiries.filter((enquiry) => {
      if (status !== "all" && enquiry.status !== status) return false;
      if (!search) return true;
      return `${enquiry.reference} ${enquiry.name} ${enquiry.email} ${enquiry.summary}`
        .toLowerCase()
        .includes(search);
    });
  }, [enquiries, query, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const updateStatus = async (
    enquiry: AccountEnquiry,
    nextStatus: AccountEnquiry["status"],
  ) => {
    await getAdminGateway().updateEnquiryStatus(enquiry.id, nextStatus);
    setMessage(
      `${enquiry.reference} marked ${STATUS_LABELS[nextStatus]}. Customer history reflects the change.`,
    );
    await load();
  };

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Lead management"
        title="Customer enquiries."
        description="Search, filter and update the status of property, newsletter and visit enquiries. No message is sent from this dashboard."
      />

      {message ? (
        <p role="status" className="border border-champagne/50 bg-champagne/10 px-5 py-4 text-sm text-charcoal">
          {message}
        </p>
      ) : null}

      <div className="grid gap-4 border border-midnight/12 bg-white p-5 sm:grid-cols-[1fr_220px]">
        <AdminSearch
          value={query}
          onChange={(value) => {
            setQuery(value);
            setPage(1);
          }}
          placeholder="Search reference, name, email or summary"
          label="Search enquiries"
        />
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          aria-label="Filter enquiries by status"
          className="h-12 border border-midnight/20 bg-white px-4 font-sans text-sm"
        >
          <option value="all">All statuses</option>
          {STATUSES.map((option) => (
            <option key={option} value={option}>
              {STATUS_LABELS[option]}
            </option>
          ))}
        </select>
      </div>

      <div className="border border-midnight/12 bg-white">
        {loading ? (
          <div className="h-72 animate-pulse bg-midnight/[0.03]" />
        ) : pageItems.length === 0 ? (
          <AdminEmpty
            title="No enquiries found"
            description="Enquiries from contact forms, property pages, newsletter and visits will appear here."
          />
        ) : (
          <ul>
            {pageItems.map((enquiry) => (
              <li
                key={enquiry.id}
                className="border-b border-midnight/10 p-6 last:border-b-0"
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-xs text-stone">
                        {enquiry.reference}
                      </span>
                      <span className="border border-midnight/15 px-2.5 py-1 font-sans text-[8px] font-semibold uppercase tracking-[0.18em] text-charcoal/70">
                        {STATUS_LABELS[enquiry.status]}
                      </span>
                    </div>
                    <p className="mt-3 font-display text-2xl text-midnight">
                      {enquiry.summary}
                    </p>
                    <p className="mt-2 text-sm text-charcoal/70">
                      {enquiry.name} · {enquiry.email}
                    </p>
                    <p className="mt-1 text-xs text-stone">
                      {formatReceiptDate(enquiry.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {STATUSES.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => void updateStatus(enquiry, option)}
                        className="border border-midnight/15 px-2.5 py-1.5 font-sans text-[8px] font-semibold uppercase tracking-[0.14em] text-charcoal/65 transition-colors hover:border-champagne"
                      >
                        {STATUS_LABELS[option]}
                      </button>
                    ))}
                  </div>
                </div>
              </li>
            ))}
          </ul>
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

export default AdminEnquiries;