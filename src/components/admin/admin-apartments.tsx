"use client";

import { useMemo, useState } from "react";

import {
  AdminEmpty,
  AdminPageHeader,
  AdminPagination,
  AdminSearch,
} from "@/components/admin/admin-primitives";
import { AVAILABILITY_COLORS, AVAILABILITY_LABELS } from "@/data/inventory";
import { getAdminGateway } from "@/services/admin";
import { useAdminDataStore } from "@/store/use-admin-data-store";
import { formatInr, cn } from "@/lib/utils";
import type { TowerCode } from "@/types";

const PAGE_SIZE = 12;
const STATUS_OPTIONS = ["available", "reserved", "sold", "unavailable"] as const;

export function AdminApartments() {
  const units = useAdminDataStore((state) => state.inventoryUnits);
  const [query, setQuery] = useState("");
  const [tower, setTower] = useState<TowerCode | "all">("all");
  const [status, setStatus] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState("");

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return units.filter((unit) => {
      if (tower !== "all" && unit.towerCode !== tower) return false;
      if (status !== "all" && unit.status !== status) return false;
      if (!search) return true;
      return `${unit.id} ${unit.configuration} ${unit.facing}`
        .toLowerCase()
        .includes(search);
    });
  }, [query, status, tower, units]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const changeStatus = async (
    id: string,
    nextStatus: (typeof STATUS_OPTIONS)[number],
  ) => {
    await getAdminGateway().setApartmentStatus(id, nextStatus);
    setMessage(
      `${id} is now ${AVAILABILITY_LABELS[nextStatus]}. The public 3D explorer reflects the change.`,
    );
  };

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Inventory management"
        title="Apartments and availability."
        description="Manage the 240 deterministic apartments. Availability changes are reflected in the public 3D explorer and selection panel."
      />

      {message ? (
        <p role="status" className="border border-champagne/50 bg-champagne/10 px-5 py-4 text-sm text-charcoal">
          {message}
        </p>
      ) : null}

      <div className="grid gap-4 border border-midnight/12 bg-white p-5 sm:grid-cols-3">
        <AdminSearch
          value={query}
          onChange={(value) => {
            setQuery(value);
            setPage(1);
          }}
          placeholder="Search apartment ID, configuration or facing"
          label="Search apartments"
        />
        <select
          value={tower}
          onChange={(event) => {
            setTower(event.target.value as TowerCode | "all");
            setPage(1);
          }}
          aria-label="Filter by tower"
          className="h-12 border border-midnight/20 bg-white px-4 font-sans text-sm"
        >
          <option value="all">All towers</option>
          <option value="A">Tower A</option>
          <option value="B">Tower B</option>
          <option value="C">Tower C</option>
        </select>
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by availability"
          className="h-12 border border-midnight/20 bg-white px-4 font-sans text-sm"
        >
          <option value="all">All statuses</option>
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {AVAILABILITY_LABELS[option]}
            </option>
          ))}
        </select>
      </div>

      <div className="border border-midnight/12 bg-white">
        {pageItems.length === 0 ? (
          <AdminEmpty
            title="No apartments found"
            description="Try another search or filter."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] border-collapse text-left">
              <thead>
                <tr className="border-b border-midnight/10 bg-[#f8f5ef]">
                  {[
                    "Apartment",
                    "Tower / Floor",
                    "Configuration",
                    "Carpet / Built-up",
                    "Price",
                    "Status",
                    "Change",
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
                {pageItems.map((unit) => (
                  <tr key={unit.id} className="border-b border-midnight/10">
                    <td className="px-5 py-4">
                      <p className="font-display text-xl text-midnight">
                        {unit.id}
                      </p>
                      <p className="mt-1 text-[10px] text-stone">
                        {unit.unitNumber}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-charcoal/70">
                      Tower {unit.towerCode} · Floor {unit.floorNumber}
                    </td>
                    <td className="px-5 py-4 text-xs text-charcoal/70">
                      {unit.configuration}
                      <span className="mt-1 block text-stone">
                        {unit.facing}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-charcoal/70">
                      {unit.carpetAreaSqft.toLocaleString("en-IN")} / {unit.builtUpAreaSqft.toLocaleString("en-IN")} sq. ft.
                    </td>
                    <td className="px-5 py-4 text-xs text-charcoal/70">
                      {formatInr(unit.priceInr)}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className="inline-flex items-center gap-2 font-sans text-[9px] font-semibold uppercase tracking-[0.16em]"
                        style={{ color: AVAILABILITY_COLORS[unit.status] }}
                      >
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor: AVAILABILITY_COLORS[unit.status],
                          }}
                        />
                        {AVAILABILITY_LABELS[unit.status]}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {STATUS_OPTIONS.map((option) => (
                          <button
                            key={option}
                            type="button"
                            onClick={() => void changeStatus(unit.id, option)}
                            aria-pressed={unit.status === option}
                            className={cn(
                              "border px-2.5 py-1.5 font-sans text-[8px] font-semibold uppercase tracking-[0.14em] transition-colors",
                              unit.status === option
                                ? "border-midnight bg-midnight text-ivory"
                                : "border-midnight/15 text-charcoal/65 hover:border-champagne",
                            )}
                          >
                            {AVAILABILITY_LABELS[option]}
                          </button>
                        ))}
                      </div>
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

export default AdminApartments;