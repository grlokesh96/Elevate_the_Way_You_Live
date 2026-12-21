"use client";

import * as maplibregl from "maplibre-gl";
import { useEffect, useRef } from "react";

import "maplibre-gl/dist/maplibre-gl.css";

import type { LocationAdvantage } from "@/data/home-content";

const CATEGORY_COLORS: Record<LocationAdvantage["category"], string> = {
  school: "#c8a96b",
  hospital: "#b96b62",
  metro: "#7e9eb2",
  "it-park": "#8ea47a",
  mall: "#b393bd",
  restaurant: "#d29a68",
  airport: "#8a8f98",
  highway: "#d2c46d",
};

interface LocationMapProps {
  places: LocationAdvantage[];
  selectedPlace: LocationAdvantage | null;
  onSelectPlace: (place: LocationAdvantage) => void;
  onUnavailable: () => void;
}

export function LocationMap({
  places,
  selectedPlace,
  onSelectPlace,
  onUnavailable,
}: LocationMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);

  useEffect(() => {
    if (!containerRef.current) return;

    let cancelled = false;
    let timeout = 0;

    try {
      const map = new maplibregl.Map({
        container: containerRef.current,
        center: [78.36, 17.44],
        zoom: 10.4,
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
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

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
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    places.forEach((place) => {
      const element = document.createElement("button");
      element.type = "button";
      element.className = "elevora-map-marker";
      element.style.backgroundColor = CATEGORY_COLORS[place.category];
      element.setAttribute(
        "aria-label",
        `${place.name}, ${place.travelTime} sample travel time`,
      );
      element.addEventListener("click", () => onSelectPlace(place));

      const popup = new maplibregl.Popup({ offset: 16, closeButton: false }).setHTML(
        `<strong>${place.name}</strong><br/><span>${place.travelTime} · Sample travel time</span>`,
      );

      const marker = new maplibregl.Marker({ element })
        .setLngLat([place.coordinates.lng, place.coordinates.lat])
        .setPopup(popup)
        .addTo(map);
      markersRef.current.push(marker);
    });
  }, [onSelectPlace, places]);

  useEffect(() => {
    if (!selectedPlace || !mapRef.current) return;
    mapRef.current.flyTo({
      center: [selectedPlace.coordinates.lng, selectedPlace.coordinates.lat],
      zoom: 12.5,
      duration: 900,
      essential: false,
    });
  }, [selectedPlace]);

  return (
    <div
      ref={containerRef}
      className="h-full min-h-[480px] w-full bg-charcoal"
      role="region"
      aria-label="Interactive map of sample nearby places"
    />
  );
}

export default LocationMap;

export { CATEGORY_COLORS };