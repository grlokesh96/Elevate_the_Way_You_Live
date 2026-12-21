"use client";

import * as maplibregl from "maplibre-gl";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import "maplibre-gl/dist/maplibre-gl.css";

import { detectWebGL } from "@/components/3d/webgl";
import { useMounted } from "@/hooks/use-reduced-motion";
import { formatInrCrore } from "@/lib/utils";
import type { Listing } from "@/types";

export function PropertyMapFallback({
  listings,
}: {
  listings: Listing[];
}) {
  return (
    <div
      className="relative min-h-[480px] overflow-hidden bg-[#171b1c]"
      role="region"
      aria-label="Schematic property map fallback"
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 800 500"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern id="property-map-grid" width="80" height="80" patternUnits="userSpaceOnUse">
            <path
              d="M 80 0 L 0 0 0 80"
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.05"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="800" height="500" fill="url(#property-map-grid)" />
        <path
          d="M-20 390 C 180 320, 310 390, 480 260 S 690 120, 830 170"
          fill="none"
          stroke="#c8a96b"
          strokeOpacity="0.4"
          strokeWidth="8"
        />
        <path
          d="M100 -20 C 170 160, 120 320, 210 520"
          fill="none"
          stroke="#f8f5ef"
          strokeOpacity="0.1"
          strokeWidth="3"
        />
        <path
          d="M600 -20 C 520 170, 640 320, 570 520"
          fill="none"
          stroke="#f8f5ef"
          strokeOpacity="0.1"
          strokeWidth="3"
        />
      </svg>

      <div className="absolute inset-0 p-6 sm:p-8">
        <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-champagne">
          Free-compatible schematic map
        </p>
        <p className="mt-2 max-w-sm text-xs leading-6 text-ivory/55">
          Live tiles or WebGL are unavailable. Every property remains available
          below and in grid/list view with the same filters and pricing.
        </p>
        <ul className="mt-7 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing, index) => (
            <li key={listing.id}>
              <Link
                href={`/properties/${listing.slug}`}
                className="group flex items-start gap-3 border border-white/12 bg-midnight/70 p-3 transition-colors hover:border-champagne"
              >
                <span className="mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-champagne font-sans text-[9px] font-semibold text-midnight">
                  {index + 1}
                </span>
                <span>
                  <span className="block font-display text-lg leading-tight text-ivory group-hover:text-champagne">
                    {listing.location.locality}
                  </span>
                  <span className="mt-1 block text-[10px] uppercase tracking-[0.16em] text-stone">
                    {formatInrCrore(listing.priceInr)} · {listing.areaSqft.toLocaleString("en-IN")} sq. ft.
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function LivePropertyMap({
  listings,
  onUnavailable,
}: {
  listings: Listing[];
  onUnavailable: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    let cancelled = false;
    let timeout = 0;

    try {
      const map = new maplibregl.Map({
        container: containerRef.current,
        center: [78.38, 17.44],
        zoom: 10.2,
        attributionControl: false,
        style: {
          version: 8,
          sources: {
            osm: {
              type: "raster",
              tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
              attribution: "© OpenStreetMap contributors",
            },
          },
          layers: [
            {
              id: "osm",
              type: "raster",
              source: "osm",
              minzoom: 0,
              maxzoom: 19,
            },
          ],
        },
      });
      mapRef.current = map;
      map.addControl(
        new maplibregl.AttributionControl({ compact: true }),
        "bottom-right",
      );
      map.addControl(
        new maplibregl.NavigationControl({ showCompass: false }),
        "top-right",
      );

      map.on("load", () => {
        if (cancelled) return;
        window.clearTimeout(timeout);
        map.resize();
      });
      map.on("error", () => {
        if (!cancelled) onUnavailable();
      });

      timeout = window.setTimeout(() => {
        if (!cancelled && !map.loaded()) onUnavailable();
      }, 10000);
    } catch {
      onUnavailable();
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const markers: maplibregl.Marker[] = [];
    listings.forEach((listing) => {
      if (!listing.location.coordinates) return;
      const element = document.createElement("a");
      element.href = `/properties/${listing.slug}`;
      element.className = "elevora-map-marker";
      element.setAttribute(
        "aria-label",
        `${listing.title}, ${formatInrCrore(listing.priceInr)}`,
      );

      const popup = new maplibregl.Popup({ offset: 16, closeButton: false }).setHTML(
        `<a href="/properties/${listing.slug}"><strong>${listing.title}</strong><br/><span>${listing.location.locality} · ${formatInrCrore(listing.priceInr)}</span></a>`,
      );

      const marker = new maplibregl.Marker({ element })
        .setLngLat([
          listing.location.coordinates.lng,
          listing.location.coordinates.lat,
        ])
        .setPopup(popup)
        .addTo(map);
      markers.push(marker);
    });

    const coordinates = listings
      .map((listing) => listing.location.coordinates)
      .filter(
        (coordinates): coordinates is { lat: number; lng: number } =>
          coordinates !== undefined,
      );

    if (coordinates.length > 1) {
      const bounds = coordinates.reduce(
        (bounds, coordinate) => bounds.extend([coordinate.lng, coordinate.lat]),
        new maplibregl.LngLatBounds(
          [coordinates[0].lng, coordinates[0].lat],
          [coordinates[0].lng, coordinates[0].lat],
        ),
      );
      map.fitBounds(bounds, { padding: 70, maxZoom: 12, duration: 600 });
    }

    return () => markers.forEach((marker) => marker.remove());
  }, [listings]);

  return (
    <div
      ref={containerRef}
      className="h-full min-h-[520px] w-full bg-charcoal"
      role="region"
      aria-label="Property map with all filtered listings"
    />
  );
}

export function PropertyMap({ listings }: { listings: Listing[] }) {
  const mounted = useMounted();
  const webgl = mounted ? detectWebGL() : null;
  const [failed, setFailed] = useState(false);

  if (webgl === null) {
    return (
      <div className="flex min-h-[520px] items-center justify-center bg-charcoal">
        <p className="font-sans text-[10px] uppercase tracking-[0.28em] text-champagne">
          Preparing property map
        </p>
      </div>
    );
  }

  if (!webgl || failed) {
    return <PropertyMapFallback listings={listings} />;
  }

  return (
    <LivePropertyMap
      listings={listings}
      onUnavailable={() => setFailed(true)}
    />
  );
}

export default PropertyMap;