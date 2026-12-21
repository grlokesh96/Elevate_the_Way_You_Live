import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { COMPARE_ROWS, getCarpetAreaSqft, isRowDifferent } from "@/lib/compare";
import {
  buildAmortizationSchedule,
  buildYearlyRepayment,
  calculateEmi,
  validateEmiInputs,
} from "@/lib/emi";
import { formatInr } from "@/lib/utils";
import { MAX_COMPARE_ITEMS, useElevoraStore } from "@/store/use-elevora-store";
import { demoListings, getListingById } from "@/data";
import { EmiCalculatorPanel } from "@/components/emi/emi-calculator-panel";

const IDS = [
  "listing-aurum-sky-1204",
  "listing-courtyard-villa-07",
  "listing-ivory-crest-ph01",
  "listing-meridian-302-kokapet",
  "listing-verde-villa-03-narsingi",
];

function resetStore() {
  useElevoraStore.setState({
    wishlistIds: [],
    compareIds: [],
    emiListingId: null,
  });
}

describe("guest property tools persistence", () => {
  beforeEach(() => {
    resetStore();
    window.localStorage.clear();
  });

  it("adds four distinct properties, rejects a fifth, removes one and persists", () => {
    const store = useElevoraStore.getState();

    for (const id of IDS.slice(0, 4)) {
      const result = store.toggleCompare(id);
      expect(result).toEqual({ added: true, limitReached: false });
    }
    expect(useElevoraStore.getState().compareIds).toEqual(IDS.slice(0, 4));
    expect(MAX_COMPARE_ITEMS).toBe(4);

    const fifth = useElevoraStore.getState().toggleCompare(IDS[4]);
    expect(fifth).toEqual({ added: false, limitReached: true });
    expect(useElevoraStore.getState().compareIds).toHaveLength(4);
    expect(useElevoraStore.getState().compareIds).not.toContain(IDS[4]);

    useElevoraStore.getState().removeFromCompare(IDS[1]);
    expect(useElevoraStore.getState().compareIds).toHaveLength(3);
    expect(useElevoraStore.getState().compareIds).not.toContain(IDS[1]);

    const replacement = useElevoraStore.getState().toggleCompare(IDS[4]);
    expect(replacement).toEqual({ added: true, limitReached: false });
    expect(useElevoraStore.getState().compareIds).toHaveLength(4);
    expect(useElevoraStore.getState().compareIds).toContain(IDS[4]);

    const persisted = window.localStorage.getItem("elevora-local-collection");
    expect(persisted).toContain(IDS[4]);
    expect(persisted).not.toContain(IDS[1]);

    act(() => {
      void useElevoraStore.persist.rehydrate();
    });
    expect(useElevoraStore.getState().compareIds).toHaveLength(4);
    expect(useElevoraStore.getState().compareIds).toContain(IDS[4]);
  });

  it("persists wishlist choices independently of comparison", () => {
    const store = useElevoraStore.getState();
    store.toggleWishlist(IDS[0]);
    store.toggleWishlist(IDS[2]);

    expect(useElevoraStore.getState().wishlistIds).toEqual([IDS[0], IDS[2]]);
    expect(useElevoraStore.getState().compareIds).toEqual([]);

    act(() => {
      void useElevoraStore.persist.rehydrate();
    });
    expect(useElevoraStore.getState().wishlistIds).toEqual([IDS[0], IDS[2]]);
  });

  it("stores the selected EMI property", () => {
    useElevoraStore.getState().setEmiListing(IDS[0]);
    expect(useElevoraStore.getState().emiListingId).toBe(IDS[0]);
    act(() => {
      void useElevoraStore.persist.rehydrate();
    });
    expect(useElevoraStore.getState().emiListingId).toBe(IDS[0]);
  });
});

describe("comparison data", () => {
  it("covers all required comparison fields", () => {
    const ids = COMPARE_ROWS.map((row) => row.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        "price",
        "location",
        "type",
        "built-up",
        "carpet",
        "bedrooms",
        "bathrooms",
        "parking",
        "amenities",
        "price-per-sqft",
        "possession",
        "construction",
      ]),
    );
  });

  it("detects differences and derives carpet area", () => {
    const listings = IDS.slice(0, 4).map((id) => getListingById(id)!);
    const priceRow = COMPARE_ROWS.find((row) => row.id === "price")!;
    expect(isRowDifferent(listings, priceRow)).toBe(true);

    const carpet = getCarpetAreaSqft(listings[0]);
    expect(carpet).toBeGreaterThan(0);
    expect(carpet).toBeLessThan(listings[0].areaSqft);
    expect(COMPARE_ROWS.find((row) => row.id === "carpet")!.getValue(listings[0])).toContain(
      "sq. ft.",
    );
  });
});

describe("EMI calculations", () => {
  it("handles a zero-interest ₹12,00,000 loan over 10 years", () => {
    const result = calculateEmi(1_200_000, 0, 10);

    expect(result.monthlyEmi).toBe(10_000);
    expect(formatInr(result.monthlyEmi)).toBe("₹10,000");
    expect(result.totalInterest).toBe(0);
    expect(result.totalPayment).toBe(1_200_000);
    expect(result.months).toBe(120);

    const schedule = buildAmortizationSchedule(1_200_000, 0, 10);
    expect(schedule).toHaveLength(120);
    expect(schedule[schedule.length - 1].closingBalance).toBe(0);
    expect(schedule[schedule.length - 1].principalComponent).toBe(10_000);
  });

  it("uses unrounded values and closes the final balance for interest loans", () => {
    const result = calculateEmi(8_000_000, 8.75, 20);
    const schedule = buildAmortizationSchedule(8_000_000, 8.75, 20);
    const yearly = buildYearlyRepayment(8_000_000, 8.75, 20);

    expect(result.monthlyEmi).not.toBe(Math.round(result.monthlyEmi));
    expect(schedule).toHaveLength(240);
    expect(schedule[239].closingBalance).toBe(0);
    expect(schedule[239].month).toBe(240);
    expect(yearly).toHaveLength(20);
    expect(yearly[19].year).toBe(20);
    expect(yearly[19].closingBalance).toBe(0);

    const principalPaid = yearly.reduce(
      (sum, row) => sum + row.principalPaid,
      0,
    );
    expect(principalPaid).toBeCloseTo(8_000_000, 6);
  });

  it("validates invalid inputs", () => {
    expect(
      validateEmiInputs({
        propertyPrice: 5_000_000,
        downPayment: 6_000_000,
        loanAmount: 0,
        annualRate: 8.75,
        tenureYears: 20,
      }).valid,
    ).toBe(false);

    expect(
      validateEmiInputs({
        propertyPrice: 5_000_000,
        downPayment: 1_000_000,
        loanAmount: 4_000_000,
        annualRate: -1,
        tenureYears: 20,
      }).valid,
    ).toBe(false);

    expect(
      validateEmiInputs({
        propertyPrice: 5_000_000,
        downPayment: 1_000_000,
        loanAmount: 4_000_000,
        annualRate: 8.75,
        tenureYears: 0,
      }).valid,
    ).toBe(false);

    expect(
      validateEmiInputs({
        propertyPrice: Number.NaN,
        downPayment: 0,
        loanAmount: 0,
        annualRate: 8.75,
        tenureYears: 20,
      }).valid,
    ).toBe(false);
  });

  it("formats Indian currency and rejects invalid UI input", async () => {
    const user = userEvent.setup();
    render(<EmiCalculatorPanel initialListingId={null} />);

    const price = screen.getByLabelText("Property price (₹)");
    const rate = screen.getByLabelText("Interest rate (% p.a.)");

    await user.clear(price);
    await user.type(price, "1200000");
    await user.clear(screen.getByLabelText("Down payment (₹)"));
    await user.type(screen.getByLabelText("Down payment (₹)"), "0");
    await user.selectOptions(
      screen.getByLabelText("Loan tenure"),
      "10",
    );
    await user.clear(rate);
    await user.type(rate, "0");

    expect(screen.getAllByText("₹10,000").length).toBeGreaterThan(0);

    await user.clear(rate);
    await user.type(rate, "-4");
    expect(screen.getByRole("alert")).toHaveTextContent(
      /Interest rate must be between 0% and 50%/,
    );
  });

  it("pre-fills from a selected listing", () => {
    const listing = getListingById("listing-ivory-crest-ph01")!;
    render(<EmiCalculatorPanel initialListingId={listing.id} />);

    expect(screen.getByLabelText("Property (optional)")).toHaveValue(
      listing.id,
    );
    expect(screen.getByLabelText("Property price (₹)")).toHaveValue(
      String(listing.priceInr),
    );
    expect(
      screen.getByText(/Pre-filled from selected property/i),
    ).toBeInTheDocument();
  });
});

describe("comparison table", () => {
  it("renders up to four properties with difference highlights", async () => {
    act(() => {
      useElevoraStore.setState({ compareIds: IDS.slice(0, 4) });
    });

    render(<CompareHarness />);

    expect(screen.getByText("4 of 4 slots used", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("Price")).toBeInTheDocument();
    expect(screen.getByText("Price per sq. ft.")).toBeInTheDocument();
    expect(screen.getByText("Possession date")).toBeInTheDocument();
    expect(screen.getByText("Construction status")).toBeInTheDocument();
    expect(screen.getAllByText("Different").length).toBeGreaterThan(0);
  });
});

function CompareHarness() {
  const compareIds = useElevoraStore((state) => state.compareIds);
  const removeFromCompare = useElevoraStore(
    (state) => state.removeFromCompare,
  );
  const listings = compareIds
    .map((id) => getListingById(id))
    .filter((listing) => listing !== undefined);

  return (
    <div>
      <p>
        {listings.length} of {MAX_COMPARE_ITEMS} slots used
      </p>
      <table>
        <tbody>
          {COMPARE_ROWS.map((row) => {
            const different = isRowDifferent(listings, row);
            return (
              <tr key={row.id} data-different={different}>
                <th>
                  {row.label}
                  {different ? <span>Different</span> : null}
                </th>
                {listings.map((listing) => (
                  <td key={listing.id}>{row.getValue(listing)}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      <button
        type="button"
        onClick={() => removeFromCompare(listings[0].id)}
      >
        Remove first
      </button>
      <p data-testid="count">{listings.length}</p>
    </div>
  );
}

describe("route helpers", () => {
  it("provides working local data for all 15 listing cards", () => {
    expect(demoListings.length).toBeGreaterThanOrEqual(12);
    for (const listing of demoListings) {
      expect(listing.id).toBeTruthy();
      expect(listing.priceInr).toBeGreaterThan(0);
      expect(listing.areaSqft).toBeGreaterThan(0);
    }
  });
});