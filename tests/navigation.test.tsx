import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SiteHeader } from "@/components/layout/site-header";
import { PRIMARY_NAV_LINKS, RESIDENCES_LINK } from "@/constants/site";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({
    session: null,
    profile: null,
    loading: false,
    mode: "local",
  }),
}));

const FUTURE_LABELS: string[] = [];

describe("SiteHeader", () => {
  it("renders the Elevora brand and only working navigation links", () => {
    render(<SiteHeader />);

    expect(
      screen.getByRole("link", { name: "Elevora — home" }),
    ).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByRole("link", { name: "Properties" })).toHaveAttribute(
      "href",
      "/properties",
    );
    expect(screen.getByRole("link", { name: "Projects" })).toHaveAttribute(
      "href",
      "/projects",
    );
    expect(screen.getByRole("link", { name: "3D Explorer" })).toHaveAttribute(
      "href",
      "/explore-3d",
    );
    expect(screen.getByRole("link", { name: "Virtual Tour" })).toHaveAttribute(
      "href",
      "/virtual-tour",
    );
    expect(screen.getByRole("link", { name: "Floor Plans" })).toHaveAttribute(
      "href",
      "/floor-plans",
    );
    expect(screen.getByRole("link", { name: "About Us" })).toHaveAttribute(
      "href",
      "/about",
    );
    expect(screen.getByRole("link", { name: "Login" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(
      screen.getByRole("link", { name: RESIDENCES_LINK.label }),
    ).toHaveAttribute("href", "/#residences");
  });

  it("hides future destinations until they exist", () => {
    render(<SiteHeader />);

    for (const label of FUTURE_LABELS) {
      expect(
        screen.queryByRole("link", { name: new RegExp(label, "i") }),
      ).not.toBeInTheDocument();
    }
  });

  it("opens the mobile menu, moves focus, and closes with Escape", async () => {
    const user = userEvent.setup();
    render(<SiteHeader />);

    const toggle = screen.getByRole("button", {
      name: "Open navigation menu",
    });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    await user.click(toggle);

    const dialog = screen.getByRole("dialog", { name: "Mobile navigation" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveAttribute("aria-controls", "mobile-navigation");

    const mobileLinks = within(dialog).getAllByRole("link");
    expect(mobileLinks[0]).toHaveFocus();

    for (const link of PRIMARY_NAV_LINKS) {
      expect(
        within(dialog).getByRole("link", { name: link.label }),
      ).toBeInTheDocument();
    }

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
  });

  it("keeps keyboard focus inside the open mobile menu", async () => {
    const user = userEvent.setup();
    render(<SiteHeader />);

    const toggle = screen.getByRole("button", {
      name: "Open navigation menu",
    });
    await user.click(toggle);

    const dialog = screen.getByRole("dialog", { name: "Mobile navigation" });
    const focusable = within(dialog).getAllByRole("link");
    const lastLink = focusable[focusable.length - 1];

    lastLink.focus();
    await user.tab();
    expect(toggle).toHaveFocus();

    await user.tab({ shift: true });
    expect(lastLink).toHaveFocus();
  });
});
describe("navigation lifecycle", () => {
  it("hides after downward travel and reveals on the first upward frame", async () => {
    const { unmount } = render(<SiteHeader />);
    const header = screen.getByRole("banner");
    const scroll = async (y: number) => {
      vi.stubGlobal("scrollY", y);
      window.dispatchEvent(new Event("scroll"));
      await new Promise(requestAnimationFrame);
    };
    try {
      await scroll(200);
      expect(header).toHaveAttribute("data-hidden");
      expect(header).toHaveAttribute("data-scrolled");
      await scroll(199);
      expect(header).not.toHaveAttribute("data-hidden");
      await scroll(0);
      expect(header).not.toHaveAttribute("data-scrolled");
      window.dispatchEvent(new Event("scroll"));
      const cancel = vi.spyOn(window, "cancelAnimationFrame");
      unmount();
      expect(cancel).toHaveBeenCalled();
      cancel.mockRestore();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("releases menu ownership on resize and history navigation without modifying other locks", async () => {
    const user = userEvent.setup();
    const desktop = new EventTarget();
    vi.stubGlobal("matchMedia", () => desktop);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "clip";
    try {
      const { unmount } = render(<SiteHeader />);
      const toggle = screen.getByRole("button", {
        name: "Open navigation menu",
      });
      for (const [target, name] of [
        [desktop, "change"],
        [window, "popstate"],
        [window, "hashchange"],
      ] as const) {
        await user.click(toggle);
        expect(screen.getByRole("dialog")).toBeVisible();
        act(() => {
          target.dispatchEvent(new Event(name));
        });
        expect(screen.queryByRole("dialog")).toBeNull();
        expect(document.body.style.overflow).toBe("clip");
      }
      unmount();
    } finally {
      document.body.style.overflow = previous;
      vi.unstubAllGlobals();
    }
  });
});
