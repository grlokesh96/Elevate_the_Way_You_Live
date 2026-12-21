import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Elevora — Elevate the Way You Live.",
    short_name: "Elevora",
    description:
      "A fictional luxury real estate demonstration in Hyderabad with interactive 3D residences, floor plans and virtual tours.",
    start_url: "/",
    display: "standalone",
    background_color: "#0B0B0B",
    theme_color: "#0B0B0B",
    orientation: "portrait-primary",
    categories: ["real estate", "lifestyle", "business"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
