import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SiteFooter } from "@/components/layout/site-footer";
import { DEMO_NOTICE, SITE } from "@/constants/site";

describe("SiteFooter", () => {
  it("links to every working route and marks policy drafts", () => {
    render(<SiteFooter />);

    const footer = screen.getByRole("contentinfo");

    expect(
      within(footer).getByRole("link", { name: "Home" }),
    ).toHaveAttribute("href", "/");
    expect(
      within(footer).getByRole("link", { name: "About Us" }),
    ).toHaveAttribute("href", "/about");
    expect(
      within(footer).getByRole("link", { name: /Privacy Policy/ }),
    ).toHaveAttribute("href", "/privacy-policy");
    expect(
      within(footer).getByRole("link", { name: /Terms/ }),
    ).toHaveAttribute("href", "/terms");
    expect(
      within(footer).getByRole("link", { name: "View Residences" }),
    ).toHaveAttribute("href", "/#residences");
  });

  it("clearly labels fictional data and contact details", () => {
    render(<SiteFooter />);

    expect(screen.getByText(DEMO_NOTICE)).toBeInTheDocument();
    expect(
      screen.getByText(new RegExp(SITE.email.replace(".", "\\."))),
    ).toBeInTheDocument();
    expect(SITE.email.endsWith(".example")).toBe(true);
    expect(screen.getByText(/Fictional details/)).toBeInTheDocument();
  });
});
