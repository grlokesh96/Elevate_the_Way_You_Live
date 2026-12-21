"use client";

import Link from "next/link";
import { Calculator, Check, Columns3, Heart } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useOptionalAuth } from "@/components/auth/auth-provider";
import { useMounted } from "@/hooks/use-reduced-motion";
import { getEmiUrl } from "@/lib/compare";
import { cn } from "@/lib/utils";
import {
  MAX_COMPARE_ITEMS,
  useElevoraStore,
  useElevoraStoreHydration,
} from "@/store/use-elevora-store";
import type { Listing } from "@/types";

export function PropertyToolActions({
  listing,
  compact = false,
}: {
  listing: Listing;
  compact?: boolean;
}) {
  useElevoraStoreHydration();
  const mounted = useMounted();
  const wishlistIds = useElevoraStore((state) => state.wishlistIds);
  const compareIds = useElevoraStore((state) => state.compareIds);
  const toggleWishlist = useElevoraStore((state) => state.toggleWishlist);
  const toggleCompare = useElevoraStore((state) => state.toggleCompare);
  const setEmiListing = useElevoraStore((state) => state.setEmiListing);

  const wishlisted = mounted && wishlistIds.includes(listing.id);
  const compared = mounted && compareIds.includes(listing.id);
  const compareFull =
    mounted && !compared && compareIds.length >= MAX_COMPARE_ITEMS;

  return (
    <div
      className={cn(
        "grid gap-3",
        compact ? "grid-cols-1" : "sm:grid-cols-3",
      )}
    >
      <button
        type="button"
        onClick={() => toggleWishlist(listing.id)}
        aria-pressed={wishlisted}
        className={cn(
          "inline-flex h-12 items-center justify-center gap-2 border px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors",
          wishlisted
            ? "border-champagne bg-champagne text-midnight"
            : "border-midnight/25 text-midnight hover:border-champagne",
        )}
      >
        <Heart
          aria-hidden="true"
          className={cn("h-4 w-4", wishlisted && "fill-current")}
        />
        {wishlisted ? "Wishlisted" : "Add to wishlist"}
      </button>

      <button
        type="button"
        onClick={() => toggleCompare(listing.id)}
        aria-pressed={compared}
        disabled={compareFull}
        title={
          compareFull
            ? `You can compare up to ${MAX_COMPARE_ITEMS} properties. Remove one to add another.`
            : undefined
        }
        className={cn(
          "inline-flex h-12 items-center justify-center gap-2 border px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors disabled:pointer-events-none disabled:opacity-45",
          compared
            ? "border-champagne bg-champagne/20 text-midnight"
            : "border-midnight/25 text-midnight hover:border-champagne",
        )}
      >
        {compared ? (
          <Check aria-hidden="true" className="h-4 w-4" />
        ) : (
          <Columns3 aria-hidden="true" className="h-4 w-4" />
        )}
        {compared ? "In comparison" : compareFull ? "Compare full" : "Add to compare"}
      </button>

      <Button asChild variant="dark" className="h-12">
        <Link
          href={getEmiUrl(listing.id)}
          onClick={() => setEmiListing(listing.id)}
        >
          <Calculator aria-hidden="true" className="h-4 w-4" />
          Calculate EMI
        </Link>
      </Button>
    </div>
  );
}

export function WishlistLink({ className }: { className?: string }) {
  useElevoraStoreHydration();
  const mounted = useMounted();
  const count = useElevoraStore((state) => state.wishlistIds.length);

  return (
    <Link
      href="/wishlist"
      className={cn(
        "font-sans text-[11px] font-medium uppercase tracking-[0.24em] text-ivory/75 transition-colors hover:text-champagne",
        className,
      )}
    >
      Wishlist{mounted && count > 0 ? ` (${count})` : ""}
    </Link>
  );
}

export function CompareLink({ className }: { className?: string }) {
  useElevoraStoreHydration();
  const mounted = useMounted();
  const count = useElevoraStore((state) => state.compareIds.length);

  return (
    <Link
      href="/compare"
      className={cn(
        "font-sans text-[11px] font-medium uppercase tracking-[0.24em] text-ivory/75 transition-colors hover:text-champagne",
        className,
      )}
    >
      Compare{mounted && count > 0 ? ` (${count})` : ""}
    </Link>
  );
}

export function EmiLink({ className }: { className?: string }) {
  return (
    <Link
      href="/emi-calculator"
      className={cn(
        "font-sans text-[11px] font-medium uppercase tracking-[0.24em] text-ivory/75 transition-colors hover:text-champagne",
        className,
      )}
    >
      EMI Calculator
    </Link>
  );
}

export default PropertyToolActions;
export function AdminLink({ className }: { className?: string }) {
  const auth = useOptionalAuth();
  if (!auth?.session || auth.profile?.role !== "admin") return null;

  return (
    <Link
      href="/admin"
      className={cn(
        "font-sans text-[11px] font-medium uppercase tracking-[0.24em] text-ivory/75 transition-colors hover:text-champagne",
        className,
      )}
    >
      Admin Dashboard
    </Link>
  );
}
