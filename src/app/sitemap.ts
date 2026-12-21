import type { MetadataRoute } from "next";

import { demoListings, demoProjects } from "@/data";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    "",
    "/properties",
    "/projects",
    "/explore-3d",
    "/floor-plans",
    "/virtual-tour",
    "/wishlist",
    "/compare",
    "/emi-calculator",
    "/contact",
    "/schedule-visit",
    "/about",
    "/privacy-policy",
    "/terms",
  ];

  const now = new Date();

  return [
    ...staticRoutes.map((route) => ({
      url: `${baseUrl}${route}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: route === "" ? 1 : 0.7,
    })),
    ...demoListings.map((listing) => ({
      url: `${baseUrl}/properties/${listing.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...demoProjects.map((project) => ({
      url: `${baseUrl}/projects/${project.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
