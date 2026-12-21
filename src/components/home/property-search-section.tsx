"use client";

import { AnimatePresence, motion } from "motion/react";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Reveal } from "@/components/animations/reveal";
import { Container, SectionHeading } from "@/components/layout/container";
import { PropertyCard } from "@/components/properties/property-card";
import { Input, Select } from "@/components/ui/form-controls";
import { Checkbox, Label } from "@/components/ui/form-primitives";
import { AMENITY_IDS, AMENITY_LABELS } from "@/constants/amenities";
import { POSSESSION_FILTER_OPTIONS } from "@/constants/property";
import { PROPERTY_CATEGORIES, PROPERTY_CATEGORY_LABELS } from "@/constants/site";
import { getListingLocalities } from "@/data";
import { useAdminDataStore } from "@/store/use-admin-data-store";
import {
  countActiveFilters,
  DEFAULT_SEARCH_FILTERS,
  filterListings,
  formatPriceFilterLabel,
  type PropertySearchFilters,
} from "@/lib/property-search";
import { LOCATION_FILTER_EVENT } from "@/lib/enquiry-events";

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

export function PropertySearchSection() {
  const [filters, setFilters] = useState<PropertySearchFilters>(
    DEFAULT_SEARCH_FILTERS,
  );
  const [filtersOpen, setFiltersOpen] = useState(false);

  const properties = useAdminDataStore((state) => state.properties);
  const results = useMemo(
    () => filterListings(properties, filters),
    [filters, properties],
  );
  const activeCount = countActiveFilters(filters);
  const localities = useMemo(() => getListingLocalities(), []);

  useEffect(() => {
    const handleLocationFilter = (event: Event) => {
      const locality = (event as CustomEvent<{ locality: string }>).detail
        .locality;
      setFilters((current) => ({
        ...DEFAULT_SEARCH_FILTERS,
        location: locality,
        amenities: [],
      }));
      setFiltersOpen(true);
    };

    window.addEventListener(LOCATION_FILTER_EVENT, handleLocationFilter);
    return () =>
      window.removeEventListener(LOCATION_FILTER_EVENT, handleLocationFilter);
  }, []);

  const updateFilter = <Key extends keyof PropertySearchFilters>(
    key: Key,
    value: PropertySearchFilters[Key],
  ) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const resetFilters = () => {
    setFilters(DEFAULT_SEARCH_FILTERS);
  };

  return (
    <section id="properties" className="scroll-mt-20 bg-ivory py-24 sm:py-32">
      <Container>
        <Reveal>
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              eyebrow="Property search"
              title="Find your Elevora address."
              description="Search all 15 fictional demonstration listings. Every filter updates the collection instantly, without a page reload."
            />
            <p className="max-w-xs border-l-2 border-champagne pl-5 text-xs leading-6 text-charcoal/60">
              All homes, prices and availability are sample data. Enquiries are
              saved on this device only.
            </p>
          </div>
        </Reveal>

        <Reveal className="mt-12" delay={0.08}>
          <div className="border border-midnight/15 bg-white p-5 sm:p-7">
            <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr_auto]">
              <div className="relative">
                <Label htmlFor="property-search-query" className="sr-only">
                  Search by name or locality
                </Label>
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone"
                />
                <Input
                  id="property-search-query"
                  type="search"
                  value={filters.query}
                  onChange={(event) => updateFilter("query", event.target.value)}
                  placeholder="Search by residence, locality or keyword"
                  className="pl-11"
                />
              </div>
              <div>
                <Label htmlFor="property-location" className="sr-only">
                  Location
                </Label>
                <Select
                  id="property-location"
                  aria-label="Location"
                  value={filters.location}
                  onChange={(event) => updateFilter("location", event.target.value)}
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
                aria-controls="advanced-property-filters"
                className="inline-flex h-12 items-center justify-center gap-2 border border-midnight/20 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight transition-colors hover:border-champagne lg:hidden"
              >
                <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
                Filters
                {activeCount > 0 ? ` (${activeCount})` : ""}
              </button>
            </div>

            <div
              id="advanced-property-filters"
              className={`mt-6 ${filtersOpen ? "block" : "hidden"} lg:block`}
            >
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <Label htmlFor="filter-category">Property type</Label>
                  <Select
                    id="filter-category"
                    value={filters.category}
                    onChange={(event) => updateFilter("category", event.target.value)}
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
                  <Label htmlFor="filter-min-price">Minimum budget</Label>
                  <Select
                    id="filter-min-price"
                    value={filters.minPrice}
                    onChange={(event) => updateFilter("minPrice", event.target.value)}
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
                  <Label htmlFor="filter-max-price">Maximum budget</Label>
                  <Select
                    id="filter-max-price"
                    value={filters.maxPrice}
                    onChange={(event) => updateFilter("maxPrice", event.target.value)}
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
                  <Label htmlFor="filter-bedrooms">Bedrooms</Label>
                  <Select
                    id="filter-bedrooms"
                    value={filters.bedrooms}
                    onChange={(event) => updateFilter("bedrooms", event.target.value)}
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
                  <Label htmlFor="filter-area">Area in square feet</Label>
                  <Select
                    id="filter-area"
                    value={filters.minArea}
                    onChange={(event) => updateFilter("minArea", event.target.value)}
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
                  <Label htmlFor="filter-status">Construction status</Label>
                  <Select
                    id="filter-status"
                    value={filters.status}
                    onChange={(event) => updateFilter("status", event.target.value)}
                    className="mt-2"
                  >
                    <option value="all">Any status</option>
                    <option value="planned">New launch</option>
                    <option value="under-construction">Under construction</option>
                    <option value="ready-to-move">Ready to move</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="filter-possession">Possession date</Label>
                  <Select
                    id="filter-possession"
                    value={filters.possession}
                    onChange={(event) => updateFilter("possession", event.target.value)}
                    className="mt-2"
                  >
                    {POSSESSION_FILTER_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 border border-midnight/20 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-charcoal/75 transition-colors hover:border-champagne hover:text-midnight"
                  >
                    <RotateCcw aria-hidden="true" className="h-4 w-4" />
                    Reset filters
                  </button>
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
                        onCheckedChange={(checked) => {
                          updateFilter(
                            "amenities",
                            checked === true
                              ? [...filters.amenities, amenity]
                              : filters.amenities.filter((item) => item !== amenity),
                          );
                        }}
                        aria-label={AMENITY_LABELS[amenity]}
                      />
                      {AMENITY_LABELS[amenity]}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </div>
        </Reveal>

        <div className="mt-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p
              aria-live="polite"
              className="font-display text-3xl text-midnight sm:text-4xl"
            >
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
          {activeCount > 0 ? (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-11 items-center gap-2 self-start border-b border-midnight/30 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-charcoal/75 transition-colors hover:border-champagne hover:text-midnight sm:self-auto"
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              Clear all filters
            </button>
          ) : null}
        </div>

        {results.length > 0 ? (
          <motion.div
            layout
            className="mt-9 grid gap-7 md:grid-cols-2 xl:grid-cols-3"
          >
            <AnimatePresence mode="popLayout">
              {results.map((listing) => (
                <PropertyCard key={listing.id} listing={listing} />
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <div
            role="status"
            className="mt-9 border border-dashed border-midnight/25 bg-white px-6 py-16 text-center sm:py-20"
          >
            <p className="font-display text-3xl text-midnight sm:text-4xl">
              No residences found
            </p>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-charcoal/65">
              No fictional listings match this combination of location,
              budget, configuration or amenities. Try widening the budget or
              clearing a few filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-7 inline-flex h-12 items-center gap-2 bg-midnight px-7 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-champagne hover:text-midnight"
            >
              <RotateCcw aria-hidden="true" className="h-4 w-4" />
              Show all residences
            </button>
          </div>
        )}
      </Container>
    </section>
  );
}

export default PropertySearchSection;