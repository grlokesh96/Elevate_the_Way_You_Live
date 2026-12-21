import { act } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DEMO_PASSWORD, DEMO_PROFILE_SEEDS } from "@/constants/auth";
import { getAuthMode, getAuthGateway } from "@/services/auth";
import { localAuthGateway } from "@/services/auth/local-auth";
import { localAccountGateway } from "@/services/account/local-account";
import { useElevoraStore } from "@/store/use-elevora-store";
import { useVirtualTourStore } from "@/store/use-virtual-tour-store";

function clearDemoStorage() {
  window.localStorage.clear();
  window.sessionStorage.clear();
  useElevoraStore.setState({
    wishlistIds: [],
    compareIds: [],
    emiListingId: null,
  });
  useVirtualTourStore.setState({ records: {}, currentKey: "standalone::3bhk-signature" });
}

async function signInDemo(email: string) {
  return localAuthGateway.signIn({ email, password: DEMO_PASSWORD });
}

describe("local demo authentication", () => {
  beforeEach(() => {
    clearDemoStorage();
    vi.restoreAllMocks();
  });

  it("runs in local mode without Supabase keys", () => {
    expect(getAuthMode()).toBe("local");
    expect(getAuthGateway().provider).toBe("local");
    expect(DEMO_PROFILE_SEEDS.length).toBeGreaterThan(1);
    expect(DEMO_PROFILE_SEEDS.every((profile) => profile.email.endsWith(".example"))).toBe(true);
  });

  it("signs in a demo profile, persists the session, and signs out", async () => {
    const result = await signInDemo(DEMO_PROFILE_SEEDS[0].email);
    expect(result.ok).toBe(true);
    expect(result.session?.user.id).toBe(DEMO_PROFILE_SEEDS[0].id);
    expect(result.session?.user.isDemo).toBe(true);

    // Simulate a browser reload: the session is re-read from localStorage.
    const reloaded = await localAuthGateway.getSession();
    expect(reloaded?.user.id).toBe(DEMO_PROFILE_SEEDS[0].id);

    await localAuthGateway.signOut();
    expect(await localAuthGateway.getSession()).toBeNull();
  });

  it("rejects a wrong password", async () => {
    const result = await localAuthGateway.signIn({
      email: DEMO_PROFILE_SEEDS[0].email,
      password: "wrong-password",
    });
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/incorrect/i);
  });

  it("supports password reset with a local token", async () => {
    const request = await localAuthGateway.requestPasswordReset(
      DEMO_PROFILE_SEEDS[0].email,
    );
    expect(request.ok).toBe(true);
    expect(request.resetUrl).toContain("token=");

    const token = new URL(
      request.resetUrl!,
      "http://localhost",
    ).searchParams.get("token")!;
    const reset = await localAuthGateway.resetPassword(
      token,
      "NewDemoPassword!2026",
    );
    expect(reset.ok).toBe(true);

    const oldLogin = await localAuthGateway.signIn({
      email: DEMO_PROFILE_SEEDS[0].email,
      password: DEMO_PASSWORD,
    });
    expect(oldLogin.ok).toBe(false);

    const newLogin = await localAuthGateway.signIn({
      email: DEMO_PROFILE_SEEDS[0].email,
      password: "NewDemoPassword!2026",
    });
    expect(newLogin.ok).toBe(true);
  });

  it("updates profile details for the signed-in user", async () => {
    const result = await signInDemo(DEMO_PROFILE_SEEDS[0].email);
    const userId = result.session!.user.id;
    const updated = await localAuthGateway.updateProfile(userId, {
      fullName: "Updated Demo Name",
      phone: "+91 90000 99999",
    });
    expect(updated.fullName).toBe("Updated Demo Name");
    const profile = await localAuthGateway.getProfile(userId);
    expect(profile?.phone).toBe("+91 90000 99999");
  });
});

describe("demo account isolation and preservation", () => {
  beforeEach(() => {
    clearDemoStorage();
    vi.restoreAllMocks();
  });

  it("preserves guest selections for the first profile only", async () => {
    useElevoraStore.setState({
      wishlistIds: ["listing-aurum-sky-1204"],
      compareIds: ["listing-aurum-sky-1204"],
      emiListingId: "listing-aurum-sky-1204",
    });
    window.localStorage.setItem(
      "elevora-recently-viewed",
      JSON.stringify(["listing-courtyard-villa-07"]),
    );

    const first = await signInDemo(DEMO_PROFILE_SEEDS[0].email);
    const firstData = await localAccountGateway.load(first.session!.user.id);
    expect(firstData.wishlistIds).toContain("listing-aurum-sky-1204");
    expect(firstData.compareIds).toContain("listing-aurum-sky-1204");
    expect(firstData.emiListingId).toBe("listing-aurum-sky-1204");
    expect(firstData.recentlyViewedIds).toContain(
      "listing-courtyard-villa-07",
    );

    await localAuthGateway.signOut();

    const second = await signInDemo(DEMO_PROFILE_SEEDS[1].email);
    const secondData = await localAccountGateway.load(second.session!.user.id);
    expect(secondData.wishlistIds).not.toContain("listing-aurum-sky-1204");
    expect(secondData.compareIds).not.toContain("listing-aurum-sky-1204");
    expect(secondData.recentlyViewedIds).not.toContain(
      "listing-courtyard-villa-07",
    );
  });

  it("keeps profile A data away from profile B", async () => {
    const first = await signInDemo(DEMO_PROFILE_SEEDS[0].email);
    const firstId = first.session!.user.id;
    await localAccountGateway.saveWishlist(firstId, [
      "listing-ivory-crest-ph01",
    ]);
    await localAccountGateway.saveEmiCalculation(firstId, {
      propertyKey: "listing-ivory-crest-ph01",
      propertyPrice: 97_500_000,
      downPayment: 19_500_000,
      loanAmount: 78_000_000,
      annualRate: 8.5,
      tenureYears: 20,
      monthlyEmi: 67_000,
      totalInterest: 80_000_000,
      totalPayment: 158_000_000,
    });
    await localAuthGateway.signOut();

    const second = await signInDemo(DEMO_PROFILE_SEEDS[1].email);
    const secondData = await localAccountGateway.load(second.session!.user.id);
    expect(secondData.wishlistIds).toEqual([]);
    expect(secondData.emiCalculations).toEqual([]);

    await localAuthGateway.signOut();
    const firstAgain = await signInDemo(DEMO_PROFILE_SEEDS[0].email);
    const firstDataAgain = await localAccountGateway.load(
      firstAgain.session!.user.id,
    );
    expect(firstDataAgain.wishlistIds).toEqual(["listing-ivory-crest-ph01"]);
    expect(firstDataAgain.emiCalculations).toHaveLength(1);
  });

  it("preserves selected unit, saved properties and customizations in account data", async () => {
    useVirtualTourStore.setState({
      records: {
        "A-12-03::3bhk-signature": {
          propertyKey: "A-12-03",
          layoutId: "3bhk-signature",
          wallColor: "olive-green",
          flooring: "wooden-flooring",
          furnitureStyle: "luxury",
          lighting: "sunset",
          savedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      },
      currentKey: "A-12-03::3bhk-signature",
    });

    const result = await signInDemo(DEMO_PROFILE_SEEDS[0].email);
    const data = await localAccountGateway.load(result.session!.user.id);
    expect(data.interiorConfigurations).toHaveLength(1);
    expect(data.interiorConfigurations[0].propertyKey).toBe("A-12-03");
    expect(data.interiorConfigurations[0].layoutId).toBe("3bhk-signature");
    expect(data.interiorConfigurations[0].wallColor).toBe("olive-green");
  });
});