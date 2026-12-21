import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import manifest from "@/app/manifest";
import nextConfig from "../next.config";
import { OfflineIndicator } from "@/components/layout/offline-indicator";
import { AdminContentSynchronizer } from "@/components/seo/admin-content-synchronizer";
import { useAdminDataStore } from "@/store/use-admin-data-store";

const originalOnline = Object.getOwnPropertyDescriptor(
  window.navigator,
  "onLine",
);

afterEach(() => {
  if (originalOnline) {
    Object.defineProperty(window.navigator, "onLine", originalOnline);
  }
});

describe("SEO metadata routes", () => {
  it("allows public pages and blocks admin/auth from robots", () => {
    const config = robots();
    const rule = Array.isArray(config.rules) ? config.rules[0] : config.rules;
    expect(rule?.allow).toBe("/");
    expect(rule?.disallow).toEqual(
      expect.arrayContaining(["/admin", "/dashboard", "/api"]),
    );
    expect(config.sitemap).toContain("/sitemap.xml");
  });

  it("includes key static and dynamic routes in the sitemap", () => {
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);

    expect(urls.some((url) => url.endsWith("/properties"))).toBe(true);
    expect(urls.some((url) => url.endsWith("/contact"))).toBe(true);
    expect(urls.some((url) => url.endsWith("/schedule-visit"))).toBe(true);
    expect(
      urls.some((url) => url.endsWith("/properties/aurum-sky-1204-gachibowli")),
    ).toBe(true);
    expect(
      urls.some((url) => url.endsWith("/projects/elevora-sky-gardens")),
    ).toBe(true);
    expect(urls.some((url) => url.includes("/admin"))).toBe(false);
  });

  it("provides a branded installable manifest", () => {
    const data = manifest();
    expect(data.name).toContain("Elevate the Way You Live.");
    expect(data.short_name).toBe("Elevora");
    expect(data.start_url).toBe("/");
    expect(data.display).toBe("standalone");
    expect(data.background_color).toBe("#0B0B0B");
    expect(data.icons?.[0]?.src).toBe("/icon.svg");
  });
});

describe("security and caching configuration", () => {
  it("sets protective headers and disables powered-by", async () => {
    expect(nextConfig.poweredByHeader).toBe(false);
    expect(nextConfig.reactStrictMode).toBe(true);

    const headerGroups = await nextConfig.headers?.();
    const allHeaders = (
      (headerGroups ?? []) as { headers: { key: string; value: string }[] }[]
    ).flatMap((group) => group.headers);
    const keys = allHeaders.map(
      (header: { key: string; value: string }) => header.key,
    );
    expect(keys).toEqual(
      expect.arrayContaining([
        "X-Frame-Options",
        "X-Content-Type-Options",
        "Referrer-Policy",
        "Permissions-Policy",
        "Cross-Origin-Opener-Policy",
      ]),
    );
    expect(
      allHeaders.find(
        (header: { key: string; value: string }) =>
          header.key === "X-Frame-Options",
      )?.value,
    ).toBe("SAMEORIGIN");
  });

  it("serves optimized image formats and long-lived static assets", () => {
    expect(nextConfig.images?.formats).toEqual(
      expect.arrayContaining(["image/avif", "image/webp"]),
    );
    expect(nextConfig.compress).toBe(true);
  });
});

describe("offline and admin content behavior", () => {
  it("shows the offline indicator only when offline", () => {
    Object.defineProperty(window.navigator, "onLine", {
      configurable: true,
      value: false,
    });
    render(<OfflineIndicator />);
    expect(
      screen.getByText(/You are offline/i),
    ).toBeInTheDocument();
  });

  it("synchronizes admin-managed homepage content", async () => {
    await act(async () => {
      useAdminDataStore.getState().updateContent({
        heroSubtitle: "A custom admin subtitle.",
        announcement: "Admin announcement.",
        contactNote: "Admin contact note.",
      });

      render(
        <div>
          <p id="elevora-hero-subtitle">Original</p>
          <p id="elevora-announcement">Original</p>
          <p id="elevora-contact-note">Original</p>
          <AdminContentSynchronizer />
        </div>,
      );
    });

    expect(
      document.getElementById("elevora-hero-subtitle")?.textContent,
    ).toBe("A custom admin subtitle.");
    expect(
      document.getElementById("elevora-announcement")?.textContent,
    ).toBe("Admin announcement.");
    expect(
      document.getElementById("elevora-contact-note")?.textContent,
    ).toBe("Admin contact note.");

    await act(async () => {
      useAdminDataStore.getState().resetToSeed();
    });
  });
});
