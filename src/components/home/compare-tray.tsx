"use client";

import Image from "next/image";
import Link from "next/link";
import { Columns3, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PROJECT_STATUS_LABELS } from "@/constants/property";
import { PROPERTY_CATEGORY_LABELS } from "@/constants/site";
import { useAdminDataStore } from "@/store/use-admin-data-store";
import { useMounted } from "@/hooks/use-reduced-motion";
import { formatAreaSqft, formatInr, formatInrCrore } from "@/lib/utils";
import {
  MAX_COMPARE_ITEMS,
  useElevoraStore,
  useElevoraStoreHydration,
} from "@/store/use-elevora-store";

export function CompareTray() {
  const mounted = useMounted();
  useElevoraStoreHydration();
  const compareIds = useElevoraStore((state) => state.compareIds);
  const removeFromCompare = useElevoraStore((state) => state.removeFromCompare);
  const clearCompare = useElevoraStore((state) => state.clearCompare);
  const properties = useAdminDataStore((state) => state.properties);
  const [open, setOpen] = useState(false);

  if (!mounted || compareIds.length === 0) return null;


  const listings = compareIds
    .map((id) => properties.find((listing) => listing.id === id))
    .filter((listing) => listing !== undefined);

  return (
    <div className="fixed inset-x-4 bottom-4 z-[60] mx-auto max-w-3xl border border-white/15 bg-midnight/95 p-4 text-ivory shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-md sm:inset-x-6 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-3">
          <Columns3 aria-hidden="true" className="h-5 w-5 shrink-0 text-champagne" />
          <div>
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-champagne">
              Compare locally · {listings.length}/{MAX_COMPARE_ITEMS}
            </p>
            <p className="mt-1 text-xs text-ivory/55">
              Saved on this device only. No account required.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            onClick={() => setOpen(true)}
            disabled={listings.length < 2}
          >
            Compare {listings.length > 1 ? `${listings.length} homes` : "homes"}
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/compare">Full comparison</Link>
          </Button>
          <button
            type="button"
            onClick={clearCompare}
            className="inline-flex h-10 w-10 items-center justify-center border border-white/20 text-ivory transition-colors hover:border-champagne hover:text-champagne"
            aria-label="Clear compare tray"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </div>

      <ul className="mt-4 flex flex-wrap gap-2">
        {listings.map((listing) => (
          <li
            key={listing.id}
            className="flex items-center gap-2 border border-white/12 bg-white/5 py-1.5 pl-1.5 pr-2"
          >
            <span className="relative block h-8 w-10 overflow-hidden">
              <Image
                src={listing.image.src}
                alt=""
                fill
                sizes="40px"
                className="object-cover"
              />
            </span>
            <span className="max-w-40 truncate text-[11px] text-ivory/75">
              {listing.location.locality} · {formatInrCrore(listing.priceInr)}
            </span>
            <button
              type="button"
              onClick={() => removeFromCompare(listing.id)}
              aria-label={`Remove ${listing.title} from compare`}
              className="inline-flex h-7 w-7 items-center justify-center text-ivory/55 hover:text-champagne"
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-6xl p-0">
          <div className="bg-midnight px-6 py-7 text-ivory sm:px-9">
            <DialogHeader>
              <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-champagne">
                Local comparison
              </p>
              <DialogTitle className="mt-3 font-display text-4xl">
                Residences, side by side.
              </DialogTitle>
              <DialogDescription className="mt-2 text-sm text-ivory/60">
                Demonstration data only. This comparison is stored in your
                browser and is not sent anywhere.
              </DialogDescription>
            </DialogHeader>
          </div>
          <div className="overflow-x-auto p-6 sm:p-9">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <caption className="sr-only">
                Comparison of selected fictional Elevora residences
              </caption>
              <thead>
                <tr className="border-b border-midnight/15">
                  <th
                    scope="col"
                    className="w-40 py-4 pr-4 font-sans text-[10px] uppercase tracking-[0.22em] text-stone"
                  >
                    Feature
                  </th>
                  {listings.map((listing) => (
                    <th key={listing.id} scope="col" className="p-4 align-top">
                      <span className="relative block aspect-[4/3] w-44 overflow-hidden bg-charcoal">
                        <Image
                          src={listing.image.src}
                          alt=""
                          fill
                          sizes="176px"
                          className="object-cover"
                        />
                      </span>
                      <span className="mt-4 block font-display text-xl leading-snug text-midnight">
                        {listing.title}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-sm text-charcoal/75">
                {["Price", "Location", "Category", "Configuration", "Area", "Status", "Possession"].map(
                  (label) => (
                    <tr key={label} className="border-b border-midnight/10">
                      <th
                        scope="row"
                        className="py-5 pr-4 font-sans text-[10px] uppercase tracking-[0.2em] text-stone"
                      >
                        {label}
                      </th>
                      {listings.map((listing) => {
                        const value =
                          label === "Price"
                            ? formatInr(listing.priceInr)
                            : label === "Location"
                              ? `${listing.location.locality}, Hyderabad`
                              : label === "Category"
                                ? PROPERTY_CATEGORY_LABELS[listing.category]
                                : label === "Configuration"
                                  ? listing.bedrooms
                                    ? `${listing.bedrooms} BHK · ${listing.bathrooms ?? "—"} Bath`
                                    : "Land / Office"
                                  : label === "Area"
                                    ? formatAreaSqft(listing.areaSqft)
                                    : label === "Status"
                                      ? PROJECT_STATUS_LABELS[listing.constructionStatus]
                                      : listing.possessionLabel;
                        return (
                          <td key={listing.id} className="p-5 align-top">
                            {value}
                          </td>
                        );
                      })}
                    </tr>
                  ),
                )}
                <tr>
                  <th scope="row" className="py-5 pr-4" />
                  {listings.map((listing) => (
                    <td key={listing.id} className="p-5">
                      <button
                        type="button"
                        onClick={() => {
                          removeFromCompare(listing.id);
                          if (listings.length <= 2) setOpen(false);
                        }}
                        className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-stone underline underline-offset-4 hover:text-midnight"
                      >
                        Remove
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default CompareTray;