"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Grid3X3,
  LayoutList,
  Link2,
  Map,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";

import { CompareTray } from "@/components/home/compare-tray";
import { PropertyCard } from "@/components/properties/property-card";
import { PropertyMap } from "@/components/properties/property-map";
import {
  RecentlyViewedSection,
} from "@/components/properties/recently-viewed";
import { Input, Select } from "@/components/ui/form-controls";
import { Checkbox, Label } from "@/components/ui/form-primitives";
import { AMENITY_IDS, AMENITY_LABELS } from "@/constants/amenities";
import { POSSESSION_FILTER_OPTIONS } from "@/constants/property";
import {
  PROPERTY_CATEGORIES,
  PROPERTY_CATEGORY_LABELS,
} from "@/constants/site";
import {
  buildCatalogueUrl,
  CATALOGUE_PAGE_SIZE,
  countCatalogueFilters,
  DEFAULT_CATALOGUE_FILTERS,
  getCatalogueResults,
  getListingsByLocality,
  paginateListings,
  parseCatalogueFilters,
  SORT_LABELS,
  type CatalogueFilters,
  type CatalogueSort,
  type CatalogueView,
} from "@/lib/property-catalogue";
import { formatPriceFilterLabel } from "@/lib/property-search";
import { cn } from "@/lib/utils";
import type { Listing } from "@/types";

const URL_EVENT = "elevora:catalogue-url";

function subscribeToUrl(callback: () => void) {
  window.addEventListener("popstate", callback);
  window.addEventListener(URL_EVENT, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(URL_EVENT, callback);
  };
}

function getUrlSnapshot() {
  return window.location.search;
}

function getServerUrlSnapshot() {
  return "";
}

const BUDGET_OPTIONS = [
  { value: "", label: "No minimum" },
  { value: "10000000", label: "₹1 Cr" },
  { value: "20000000", label: "₹2 Cr" },
  { value: "30000000", label: "₹3 Cr" },
  { value: "50000000", label: "₹5 Cr" },
  { value: "75000000", label: "₹7.5 Cr" },
];

const MAX_BUDGET_OPTIONS = [
  { value: "", label: "No maximum" },
  { value: "15000000", label: "₹1.5 Cr" },
  { value: "25000000", label: "₹2.5 Cr" },
  { value: "40000000", label: "₹4 Cr" },
  { value: "60000000", label: "₹6 Cr" },
  { value: "100000000", label: "₹10 Cr" },
  { value: "150000000", label: "₹15 Cr" },
];

const AREA_OPTIONS = [
  { value: "", label: "Any area" },
  { value: "1000", label: "1,000+ sq. ft." },
  { value: "2000", label: "2,000+ sq. ft." },
  { value: "3000", label: "3,000+ sq. ft." },
  { value: "5000", label: "5,000+ sq. ft." },
];

export function PropertyCatalogue({ listings }: { listings: Listing[] }) {
  const search = useSyncExternalStore(
    subscribeToUrl,
    getUrlSnapshot,
    getServerUrlSnapshot,
  );
  const filters = useMemo(
    () => parseCatalogueFilters(new URLSearchParams(search)),
    [search],
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [shareNotice, setShareNotice] = useState("");

  const results = useMemo(
    () => getCatalogueResults(listings, filters),
    [filters, listings],
  );
  const { items, totalPages, currentPage } =
    filters.view === "map"
      ? { items: results, totalPages: 1, currentPage: 1 }
      : paginateListings(results, filters.page);
  const activeCount = countCatalogueFilters(filters);
  const localities = useMemo(() => getListingsByLocality(listings), [listings]);

  const updateUrl = (
    next: CatalogueFilters,
    mode: "push" | "replace" = "replace",
  ) => {
    const url = buildCatalogueUrl(window.location.pathname, next);
    if (mode === "push") {
      window.history.pushState(window.history.state, "", url);
    } else {
      window.history.replaceState(window.history.state, "", url);
    }
    window.dispatchEvent(new Event(URL_EVENT));
  };

  const updateFilters = (
    patch: Partial<CatalogueFilters>,
    mode: "push" | "replace" = "replace",
  ) => {
    updateUrl({ ...filters, ...patch, page: 1 }, mode);
  };

  const changeView = (view: CatalogueView) => {
    updateUrl({ ...filters, view, page: 1 }, "push");
  };

  const resetFilters = () => {
    updateUrl({ ...DEFAULT_CATALOGUE_FILTERS }, "push");
  };

  const copyFilterLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareNotice("Filter link copied to your clipboard.");
    } catch {
      setShareNotice(
        "Copy the URL from your browser address bar to share these filters.",
      );
    }
  };

  const viewButtons: {
    id: CatalogueView;
    label: string;
    icon: React.ReactNode;
  }[] = [
    { id: "grid", label: "Grid", icon: <Grid3X3 className="h-4 w-4" /> },
    { id: "list", label: "List", icon: <LayoutList className="h-4 w-4" /> },
    { id: "map", label: "Map", icon: <Map className="h-4 w-4" /> },
  ];

  return (
    <div>
      <div className="border border-midnight/15 bg-white p-5 sm:p-7">
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr_auto]">
          <div className="relative">
            <Label htmlFor="catalogue-search" className="sr-only">
              Search properties
            </Label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone"
            />
            <Input
              id="catalogue-search"
              type="search"
              value={filters.query}
              onChange={(event) => updateFilters({ query: event.target.value })}
              placeholder="Search by property, locality or keyword"
              className="pl-11"
            />
          </div>
          <div>
            <Label htmlFor="catalogue-location" className="sr-only">
              Location
            </Label>
            <Select
              id="catalogue-location"
              aria-label="Location"
              value={filters.location}
              onChange={(event) =>
                updateFilters({ location: event.target.value })
              }
            >
              <option value="all">All Hyderabad locations</option>
              {localities.map((locality) => (
                <option key={locality} value={locality}>
                  {locality}
                </option>
              ))}
            </Select>
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
            aria-controls="catalogue-advanced-filters"
            className="inline-flex h-12 items-center justify-center gap-2 border border-midnight/20 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight transition-colors hover:border-champagne lg:hidden"
          >
            <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
            Filters {activeCount > 0 ? `(${activeCount})` : ""}
          </button>
        </div>

        <div
          id="catalogue-advanced-filters"
          className={`mt-6 ${filtersOpen ? "block" : "hidden"} lg:block`}
        >
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label htmlFor="catalogue-category">Property type</Label>
              <Select
                id="catalogue-category"
                value={filters.category}
                onChange={(event) =>
                  updateFilters({ category: event.target.value })
                }
                className="mt-2"
              >
                <option value="all">All property types</option>
                {PROPERTY_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {PROPERTY_CATEGORY_LABELS[category]}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="catalogue-min-price">Minimum budget</Label>
              <Select
                id="catalogue-min-price"
                value={filters.minPrice}
                onChange={(event) =>
                  updateFilters({ minPrice: event.target.value })
                }
                className="mt-2"
              >
                {BUDGET_OPTIONS.map((option) => (
                  <option key={option.value || "min"} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="catalogue-max-price">Maximum budget</Label>
              <Select
                id="catalogue-max-price"
                value={filters.maxPrice}
                onChange={(event) =>
                  updateFilters({ maxPrice: event.target.value })
                }
                className="mt-2"
              >
                {MAX_BUDGET_OPTIONS.map((option) => (
                  <option key={option.value || "max"} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="catalogue-bedrooms">Bedrooms</Label>
              <Select
                id="catalogue-bedrooms"
                value={filters.bedrooms}
                onChange={(event) =>
                  updateFilters({ bedrooms: event.target.value })
                }
                className="mt-2"
              >
                <option value="any">Any configuration</option>
                <option value="2">2+ BHK</option>
                <option value="3">3+ BHK</option>
                <option value="4">4+ BHK</option>
                <option value="5">5+ BHK</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="catalogue-area">Area in square feet</Label>
              <Select
                id="catalogue-area"
                value={filters.minArea}
                onChange={(event) =>
                  updateFilters({ minArea: event.target.value })
                }
                className="mt-2"
              >
                {AREA_OPTIONS.map((option) => (
                  <option key={option.value || "area"} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="catalogue-status">Construction status</Label>
              <Select
                id="catalogue-status"
                value={filters.status}
                onChange={(event) =>
                  updateFilters({ status: event.target.value })
                }
                className="mt-2"
              >
                <option value="all">Any status</option>
                <option value="planned">New launch</option>
                <option value="under-construction">Under construction</option>
                <option value="ready-to-move">Ready to move</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="catalogue-possession">Possession date</Label>
              <Select
                id="catalogue-possession"
                value={filters.possession}
                onChange={(event) =>
                  updateFilters({ possession: event.target.value })
                }
                className="mt-2"
              >
                {POSSESSION_FILTER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="catalogue-sort">Sort by</Label>
              <Select
                id="catalogue-sort"
                value={filters.sort}
                onChange={(event) =>
                  updateFilters(
                    { sort: event.target.value as CatalogueSort },
                    "push",
                  )
                }
                className="mt-2"
              >
                {Object.entries(SORT_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <fieldset className="mt-7 border-t border-midnight/10 pt-6">
            <legend className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-charcoal/75">
              Amenities
            </legend>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {AMENITY_IDS.map((amenity) => (
                <label
                  key={amenity}
                  className="flex cursor-pointer items-center gap-3 text-xs text-charcoal/75"
                >
                  <Checkbox
                    checked={filters.amenities.includes(amenity)}
                    onCheckedChange={(checked) =>
                      updateFilters({
                        amenities:
                          checked === true
                            ? [...filters.amenities, amenity]
                            : filters.amenities.filter(
                                (item) => item !== amenity,
                              ),
                      })
                    }
                    aria-label={AMENITY_LABELS[amenity]}
                  />
                  {AMENITY_LABELS[amenity]}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-7 flex flex-col gap-4 border-t border-midnight/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-11 items-center gap-2 border border-midnight/20 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-charcoal/75 transition-colors hover:border-champagne hover:text-midnight"
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                Clear filters
              </button>
              <button
                type="button"
                onClick={copyFilterLink}
                className="inline-flex h-11 items-center gap-2 border border-midnight/20 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-charcoal/75 transition-colors hover:border-champagne hover:text-midnight"
              >
                <Link2 aria-hidden="true" className="h-3.5 w-3.5" />
                Copy filter link
              </button>
              {shareNotice ? (
                <p role="status" className="text-xs text-charcoal/65">
                  {shareNotice}
                </p>
              ) : null}
            </div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-stone">
              Shareable URL · Back and refresh safe
            </p>
          </div>
        </div>
      </div>

      <div className="mt-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p aria-live="polite" className="font-display text-3xl text-midnight sm:text-4xl">
            {results.length} {results.length === 1 ? "residence" : "residences"}
          </p>
          <p className="mt-2 text-xs uppercase tracking-[0.18em] text-stone">
            {activeCount > 0
              ? `${activeCount} active ${activeCount === 1 ? "filter" : "filters"}${
                  filters.minPrice
                    ? ` · Min ${formatPriceFilterLabel(filters.minPrice)}`
                    : ""
                }${
                  filters.maxPrice
                    ? ` · Max ${formatPriceFilterLabel(filters.maxPrice)}`
                    : ""
                }`
              : "Showing the complete demonstration collection"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">
            View
          </span>
          <div
            className="inline-flex border border-midnight/20"
            role="group"
            aria-label="Property view"
          >
            {viewButtons.map((button) => (
              <button
                key={button.id}
                type="button"
                onClick={() => changeView(button.id)}
                aria-pressed={filters.view === button.id}
                className={cn(
                  "inline-flex h-10 items-center gap-2 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors",
                  filters.view === button.id
                    ? "bg-midnight text-ivory"
                    : "text-charcoal/70 hover:bg-midnight/5",
                )}
              >
                {button.icon}
                <span className="hidden sm:inline">{button.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {results.length === 0 ? (
        <div
          role="status"
          className="mt-9 border border-dashed border-midnight/25 bg-white px-6 py-16 text-center sm:py-20"
        >
          <p className="font-display text-3xl text-midnight sm:text-4xl">
            No properties found
          </p>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-charcoal/65">
            No fictional listings match this combination of filters. Try
            widening the budget, choosing another Hyderabad locality or clearing
            the filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-7 inline-flex h-12 items-center gap-2 bg-midnight px-7 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-champagne hover:text-midnight"
          >
            <RotateCcw aria-hidden="true" className="h-4 w-4" />
            Show all properties
          </button>
        </div>
      ) : filters.view === "map" ? (
        <div className="mt-9 grid gap-6 lg:grid-cols-12">
          <div className="overflow-hidden border border-midnight/15 lg:col-span-8">
            <PropertyMap listings={results} />
          </div>
          <div className="max-h-[560px] overflow-y-auto border border-midnight/15 bg-white lg:col-span-4">
            <ul>
              {results.map((listing) => (
                <li key={listing.id} className="border-b border-midnight/10">
                  <a
                    href={`/properties/${listing.slug}`}
                    className="block p-5 transition-colors hover:bg-midnight/[0.025]"
                  >
                    <span className="font-display text-xl leading-tight text-midnight">
                      {listing.title}
                    </span>
                    <span className="mt-2 block text-xs text-charcoal/65">
                      {listing.location.locality} · {listing.areaSqft.toLocaleString("en-IN")} sq. ft.
                    </span>
                    <span className="mt-2 block font-sans text-sm text-midnight">
                      {formatPriceFilterLabel(String(listing.priceInr))}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <>
          <motion.div
            layout
            className={cn(
              "mt-9",
              filters.view === "grid"
                ? "grid gap-7 md:grid-cols-2 xl:grid-cols-3"
                : "space-y-6",
            )}
          >
            <AnimatePresence mode="popLayout">
              {items.map((listing) => (
                <PropertyCard
                  key={listing.id}
                  listing={listing}
                  variant={filters.view === "list" ? "list" : "grid"}
                />
              ))}
            </AnimatePresence>
          </motion.div>

          {totalPages > 1 ? (
            <nav
              aria-label="Property pagination"
              className="mt-12 flex flex-col items-center justify-between gap-5 border-t border-midnight/15 pt-7 sm:flex-row"
            >
              <p className="font-sans text-[10px] uppercase tracking-[0.22em] text-stone">
                Page {currentPage} of {totalPages} · {CATALOGUE_PAGE_SIZE} per page
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateUrl(
                      { ...filters, page: currentPage - 1 },
                      "push",
                    )
                  }
                  disabled={currentPage <= 1}
                  className="inline-flex h-11 items-center gap-2 border border-midnight/20 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-midnight transition-colors hover:border-champagne disabled:pointer-events-none disabled:opacity-40"
                >
                  <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                  (page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => updateUrl({ ...filters, page }, "push")}
                      aria-current={currentPage === page ? "page" : undefined}
                      className={cn(
                        "h-11 w-11 border font-sans text-xs transition-colors",
                        currentPage === page
                          ? "border-midnight bg-midnight text-ivory"
                          : "border-midnight/20 text-charcoal/75 hover:border-champagne",
                      )}
                    >
                      {page}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  onClick={() =>
                    updateUrl(
                      { ...filters, page: currentPage + 1 },
                      "push",
                    )
                  }
                  disabled={currentPage >= totalPages}
                  className="inline-flex h-11 items-center gap-2 border border-midnight/20 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-midnight transition-colors hover:border-champagne disabled:pointer-events-none disabled:opacity-40"
                >
                  Next
                  <ChevronRight aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </nav>
          ) : null}
        </>
      )}

      <RecentlyViewedSection listings={listings} />
      <CompareTray />
    </div>
  );
}

export default PropertyCatalogue;