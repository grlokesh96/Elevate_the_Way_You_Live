"use client";

import Link from "next/link";
import { Calculator, CheckCircle2, Download, Info, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";

import { Input, Select } from "@/components/ui/form-controls";
import { Label } from "@/components/ui/form-primitives";
import { Button } from "@/components/ui/button";
import { useOptionalAuth } from "@/components/auth/auth-provider";
import { getAccountGateway } from "@/services/account";
import { demoListings, getListingById } from "@/data";
import {
  buildAmortizationSchedule,
  buildYearlyRepayment,
  calculateDownPayment,
  calculateEmi,
  clampLoanAmount,
  validateEmiInputs,
} from "@/lib/emi";
import { getEmiUrl } from "@/lib/compare";
import { formatInr, formatInrCrore, cn } from "@/lib/utils";
import {
  useElevoraStore,
  useElevoraStoreHydration,
} from "@/store/use-elevora-store";

const TENURE_OPTIONS = [5, 10, 15, 20, 25, 30, 35, 40];

function toNumber(value: string): number {
  if (value.trim() === "") return 0;
  return Number(value.replaceAll(",", ""));
}

function isValidNumberString(value: string): boolean {
  return value.trim() !== "" && Number.isFinite(Number(value.replaceAll(",", "")));
}

export function EmiPieChart({
  principal,
  interest,
}: {
  principal: number;
  interest: number;
}) {
  const total = Math.max(0, principal + interest);
  const principalPercent = total > 0 ? (principal / total) * 100 : 100;
  const interestPercent = total > 0 ? (interest / total) * 100 : 0;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const principalDash = (principalPercent / 100) * circumference;
  const interestDash = (interestPercent / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <svg
        viewBox="0 0 140 140"
        role="img"
        aria-label={`Principal ${principalPercent.toFixed(1)} percent, interest ${interestPercent.toFixed(1)} percent of total payment`}
        className="h-40 w-40 shrink-0 -rotate-90"
      >
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="#e7dfd1"
          strokeWidth="22"
        />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="#0b0b0b"
          strokeWidth="22"
          strokeDasharray={`${principalDash} ${circumference - principalDash}`}
          strokeLinecap="butt"
        >
          <title>
            Principal: {formatInr(principal)} ({principalPercent.toFixed(1)}%)
          </title>
        </circle>
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="#c8a96b"
          strokeWidth="22"
          strokeDasharray={`${interestDash} ${circumference - interestDash}`}
          strokeDashoffset={-principalDash}
          strokeLinecap="butt"
        >
          <title>
            Interest: {formatInr(interest)} ({interestPercent.toFixed(1)}%)
          </title>
        </circle>
        <text
          x="70"
          y="66"
          textAnchor="middle"
          fill="#0b0b0b"
          fontSize="11"
          fontFamily="Arial, sans-serif"
          transform="rotate(90 70 70)"
        >
          Total
        </text>
        <text
          x="70"
          y="82"
          textAnchor="middle"
          fill="#0b0b0b"
          fontSize="13"
          fontFamily="Arial, sans-serif"
          fontWeight="600"
          transform="rotate(90 70 70)"
        >
          {formatInrCrore(total)}
        </text>
      </svg>
      <dl className="w-full space-y-4">
        <div className="flex items-center justify-between gap-4 border-b border-midnight/10 pb-3">
          <dt className="flex items-center gap-2 text-xs text-charcoal/70">
            <span
              aria-hidden="true"
              className="h-3 w-3 bg-midnight"
            />
            Principal
          </dt>
          <dd className="text-right font-sans text-sm text-midnight">
            {formatInr(principal)}
            <span className="ml-2 text-[10px] text-stone">
              {principalPercent.toFixed(1)}%
            </span>
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 border-b border-midnight/10 pb-3">
          <dt className="flex items-center gap-2 text-xs text-charcoal/70">
            <span
              aria-hidden="true"
              className="h-3 w-3 bg-champagne"
            />
            Interest
          </dt>
          <dd className="text-right font-sans text-sm text-midnight">
            {formatInr(interest)}
            <span className="ml-2 text-[10px] text-stone">
              {interestPercent.toFixed(1)}%
            </span>
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function EmiCalculatorPanel({
  initialListingId = null,
  compact = false,
}: {
  initialListingId?: string | null;
  compact?: boolean;
}) {
  useElevoraStoreHydration();
  const storedEmiListingId = useElevoraStore((state) => state.emiListingId);
  const setEmiListing = useElevoraStore((state) => state.setEmiListing);

  const initialListing = getListingById(
    initialListingId ?? storedEmiListingId ?? "",
  );
  const [propertyPrice, setPropertyPrice] = useState(
    String(initialListing?.priceInr ?? 12_000_000),
  );
  const [downPayment, setDownPayment] = useState(
    String(calculateDownPayment(initialListing?.priceInr ?? 12_000_000, 20)),
  );
  const [loanAmount, setLoanAmount] = useState(
    String(
      clampLoanAmount(
        initialListing?.priceInr ?? 12_000_000,
        calculateDownPayment(initialListing?.priceInr ?? 12_000_000, 20),
      ),
    ),
  );
  const [annualRate, setAnnualRate] = useState("8.75");
  const [tenureYears, setTenureYears] = useState("20");
  const [selectedListingId, setSelectedListingId] = useState(
    initialListing?.id ?? "",
  );
  const [scheduleYear, setScheduleYear] = useState("1");
  const [downPaymentPercent, setDownPaymentPercent] = useState("20");
  const [saveNotice, setSaveNotice] = useState("");
  const auth = useOptionalAuth();

  const numeric = {
    propertyPrice: toNumber(propertyPrice),
    downPayment: toNumber(downPayment),
    loanAmount: toNumber(loanAmount),
    annualRate: toNumber(annualRate),
    tenureYears: toNumber(tenureYears),
  };

  const validation = validateEmiInputs(numeric);
  const result = useMemo(
    () =>
      validation.valid
        ? calculateEmi(
            numeric.loanAmount,
            numeric.annualRate,
            numeric.tenureYears,
          )
        : calculateEmi(0, 0, 1),
    [numeric.annualRate, numeric.loanAmount, numeric.tenureYears, validation.valid],
  );

  const schedule = useMemo(
    () =>
      validation.valid
        ? buildAmortizationSchedule(
            numeric.loanAmount,
            numeric.annualRate,
            numeric.tenureYears,
          )
        : [],
    [numeric.annualRate, numeric.loanAmount, numeric.tenureYears, validation.valid],
  );

  const yearly = useMemo(
    () =>
      validation.valid
        ? buildYearlyRepayment(
            numeric.loanAmount,
            numeric.annualRate,
            numeric.tenureYears,
          )
        : [],
    [numeric.annualRate, numeric.loanAmount, numeric.tenureYears, validation.valid],
  );

  const maxYear = Math.max(1, Math.ceil(result.months / 12));
  const selectedYear = Math.min(
    maxYear,
    Math.max(1, Math.round(toNumber(scheduleYear)) || 1),
  );
  const yearRows = schedule.filter((row) => row.year === selectedYear);

  const updateDownPayment = (value: string) => {
    setDownPayment(value);
    const down = toNumber(value);
    setLoanAmount(
      String(
        clampLoanAmount(
          toNumber(propertyPrice),
          Number.isFinite(down) ? down : 0,
        ),
      ),
    );
    if (numeric.propertyPrice > 0 && Number.isFinite(down)) {
      setDownPaymentPercent(
        String(
          Math.round((down / Math.max(1, toNumber(propertyPrice))) * 1000) /
            10,
        ),
      );
    }
  };

  const updateDownPaymentPercent = (value: string) => {
    setDownPaymentPercent(value);
    const percent = toNumber(value);
    const down = calculateDownPayment(toNumber(propertyPrice), percent);
    setDownPayment(String(down));
    setLoanAmount(String(clampLoanAmount(toNumber(propertyPrice), down)));
  };

  const updatePropertyPrice = (value: string) => {
    setPropertyPrice(value);
    const price = toNumber(value);
    const down = calculateDownPayment(price, toNumber(downPaymentPercent));
    setDownPayment(String(down));
    setLoanAmount(String(clampLoanAmount(price, down)));
  };

  const selectProperty = (id: string) => {
    setSelectedListingId(id);
    setEmiListing(id || null);
    if (!id) return;
    const listing = getListingById(id);
    if (!listing) return;
    setPropertyPrice(String(listing.priceInr));
    const percent = toNumber(downPaymentPercent) || 20;
    const down = calculateDownPayment(listing.priceInr, percent);
    setDownPayment(String(down));
    setLoanAmount(String(clampLoanAmount(listing.priceInr, down)));
    setScheduleYear("1");
  };

  const reset = () => {
    const listing = getListingById(selectedListingId);
    const price = listing?.priceInr ?? 12_000_000;
    setPropertyPrice(String(price));
    setDownPaymentPercent("20");
    const down = calculateDownPayment(price, 20);
    setDownPayment(String(down));
    setLoanAmount(String(clampLoanAmount(price, down)));
    setAnnualRate("8.75");
    setTenureYears("20");
    setScheduleYear("1");
  };

  const saveCalculation = async () => {
    if (!auth?.session) {
      setSaveNotice("Sign in to save this estimate to your account.");
      return;
    }
    if (!validation.valid) {
      setSaveNotice("Correct the highlighted inputs before saving.");
      return;
    }
    try {
      await getAccountGateway().saveEmiCalculation(auth.session.user.id, {
        propertyKey: selectedListingId || null,
        propertyPrice: numeric.propertyPrice,
        downPayment: numeric.downPayment,
        loanAmount: numeric.loanAmount,
        annualRate: numeric.annualRate,
        tenureYears: numeric.tenureYears,
        monthlyEmi: result.monthlyEmi,
        totalInterest: result.totalInterest,
        totalPayment: result.totalPayment,
      });
      setSaveNotice("Estimate saved to your account.");
    } catch {
      setSaveNotice("Unable to save the estimate. Please try again.");
    }
  };

  const downloadSchedule = () => {
    if (!validation.valid) return;
    const header = [
      "Month",
      "Year",
      "Opening balance",
      "EMI",
      "Principal",
      "Interest",
      "Closing balance",
    ];
    const rows = schedule.map((row) => [
      row.month,
      row.year,
      row.openingBalance.toFixed(2),
      row.emi.toFixed(2),
      row.principalComponent.toFixed(2),
      row.interestComponent.toFixed(2),
      row.closingBalance.toFixed(2),
    ]);
    const csv = [
      "Elevora demonstration amortization schedule",
      "Illustrative estimate only - not a loan offer",
      "",
      header.join(","),
      ...rows.map((row) => row.join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "elevora-demo-amortization.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const selectedListing = getListingById(selectedListingId);
  const hasFieldError = (value: string) =>
    value.trim() !== "" && !isValidNumberString(value);

  return (
    <div className={cn("border border-midnight/15 bg-white", compact ? "p-6" : "p-6 sm:p-9")}>
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-stone">
            Interactive EMI calculator
          </p>
          <h2 className="mt-3 font-display text-3xl text-midnight sm:text-4xl">
            Plan your home loan estimate.
          </h2>
        </div>
        <Calculator aria-hidden="true" className="h-7 w-7 text-champagne" />
      </div>

      {selectedListing ? (
        <div className="mt-6 flex flex-col gap-2 border border-champagne/40 bg-champagne/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-sans text-[9px] font-semibold uppercase tracking-[0.22em] text-charcoal">
              Pre-filled from selected property
            </p>
            <p className="mt-1 text-sm text-midnight">
              {selectedListing.title} · {formatInr(selectedListing.priceInr)}
            </p>
          </div>
          <Link
            href={`/properties/${selectedListing.slug}`}
            className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-charcoal underline underline-offset-4 hover:text-midnight"
          >
            View property
          </Link>
        </div>
      ) : null}

      <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="lg:col-span-3">
          <Label htmlFor="emi-property">Property (optional)</Label>
          <Select
            id="emi-property"
            value={selectedListingId}
            onChange={(event) => selectProperty(event.target.value)}
            className="mt-2"
          >
            <option value="">Custom property price</option>
            {demoListings.map((listing) => (
              <option key={listing.id} value={listing.id}>
                {listing.title} · {listing.location.locality}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="emi-price">Property price (₹)</Label>
          <Input
            id="emi-price"
            inputMode="decimal"
            value={propertyPrice}
            onChange={(event) => updatePropertyPrice(event.target.value)}
            aria-invalid={hasFieldError(propertyPrice)}
            className={cn("mt-2", hasFieldError(propertyPrice) && "border-[#9b4d45]")}
          />
        </div>
        <div>
          <Label htmlFor="emi-down-payment">Down payment (₹)</Label>
          <Input
            id="emi-down-payment"
            inputMode="decimal"
            value={downPayment}
            onChange={(event) => updateDownPayment(event.target.value)}
            aria-invalid={hasFieldError(downPayment)}
            className={cn("mt-2", hasFieldError(downPayment) && "border-[#9b4d45]")}
          />
          <p className="mt-2 text-xs text-stone">
            {downPaymentPercent}% of price
          </p>
        </div>
        <div>
          <Label htmlFor="emi-down-percent">Down payment (%)</Label>
          <Input
            id="emi-down-percent"
            inputMode="decimal"
            value={downPaymentPercent}
            onChange={(event) => updateDownPaymentPercent(event.target.value)}
            className="mt-2"
          />
        </div>
        <div>
          <Label htmlFor="emi-loan">Loan amount (₹)</Label>
          <Input
            id="emi-loan"
            inputMode="decimal"
            value={loanAmount}
            onChange={(event) => setLoanAmount(event.target.value)}
            aria-invalid={hasFieldError(loanAmount)}
            className={cn("mt-2", hasFieldError(loanAmount) && "border-[#9b4d45]")}
          />
          <p className="mt-2 text-xs text-stone">
            Editable · Unrounded principal is used
          </p>
        </div>
        <div>
          <Label htmlFor="emi-rate">Interest rate (% p.a.)</Label>
          <Input
            id="emi-rate"
            inputMode="decimal"
            value={annualRate}
            onChange={(event) => setAnnualRate(event.target.value)}
            aria-invalid={hasFieldError(annualRate)}
            className={cn("mt-2", hasFieldError(annualRate) && "border-[#9b4d45]")}
          />
          <p className="mt-2 text-xs text-stone">Use 0 for an interest-free loan</p>
        </div>
        <div>
          <Label htmlFor="emi-tenure">Loan tenure</Label>
          <Select
            id="emi-tenure"
            value={tenureYears}
            onChange={(event) => {
              setTenureYears(event.target.value);
              setScheduleYear("1");
            }}
            className="mt-2"
          >
            {TENURE_OPTIONS.map((years) => (
              <option key={years} value={years}>
                {years} years · {years * 12} months
              </option>
            ))}
          </Select>
        </div>
      </div>

      {!validation.valid ? (
        <div
          role="alert"
          className="mt-7 border border-[#9b4d45]/40 bg-[#9b4d45]/10 px-5 py-4"
        >
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7c3b34]">
            Check your inputs
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#7c3b34]">
            {validation.errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      ) : (
        <>
          <dl className="mt-9 grid gap-6 border-y border-midnight/15 py-7 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="font-sans text-[9px] uppercase tracking-[0.24em] text-stone">
                Monthly EMI
              </dt>
              <dd className="mt-2 font-display text-4xl text-midnight sm:text-5xl">
                {formatInr(result.monthlyEmi)}
              </dd>
              <dd className="mt-1 text-xs text-stone">
                {result.months} monthly payments
              </dd>
            </div>
            <div>
              <dt className="font-sans text-[9px] uppercase tracking-[0.24em] text-stone">
                Principal amount
              </dt>
              <dd className="mt-2 font-display text-3xl text-charcoal sm:text-4xl">
                {formatInr(result.principal)}
              </dd>
              <dd className="mt-1 text-xs text-stone">Loan amount</dd>
            </div>
            <div>
              <dt className="font-sans text-[9px] uppercase tracking-[0.24em] text-stone">
                Total interest
              </dt>
              <dd className="mt-2 font-display text-3xl text-charcoal sm:text-4xl">
                {formatInr(result.totalInterest)}
              </dd>
              <dd className="mt-1 text-xs text-stone">
                {result.monthlyRate === 0
                  ? "Zero-interest loan"
                  : `${numeric.annualRate}% p.a.`}
              </dd>
            </div>
            <div>
              <dt className="font-sans text-[9px] uppercase tracking-[0.24em] text-stone">
                Total payment
              </dt>
              <dd className="mt-2 font-display text-3xl text-charcoal sm:text-4xl">
                {formatInr(result.totalPayment)}
              </dd>
              <dd className="mt-1 text-xs text-stone">
                Principal + interest
              </dd>
            </div>
          </dl>

          <div className="mt-9 grid gap-8 lg:grid-cols-2">
            <div>
              <h3 className="font-display text-2xl text-midnight">
                Principal vs interest
              </h3>
              <div className="mt-5 border border-midnight/12 bg-[#faf8f3] p-5">
                <EmiPieChart
                  principal={result.principal}
                  interest={result.totalInterest}
                />
              </div>
            </div>
            <div>
              <h3 className="font-display text-2xl text-midnight">
                Yearly repayment breakdown
              </h3>
              <div className="mt-5 max-h-[360px] overflow-y-auto border border-midnight/12">
                <table className="w-full border-collapse text-left">
                  <thead className="sticky top-0 bg-midnight text-ivory">
                    <tr>
                      <th className="px-4 py-3 font-sans text-[9px] uppercase tracking-[0.18em]">
                        Year
                      </th>
                      <th className="px-4 py-3 font-sans text-[9px] uppercase tracking-[0.18em]">
                        Principal
                      </th>
                      <th className="px-4 py-3 font-sans text-[9px] uppercase tracking-[0.18em]">
                        Interest
                      </th>
                      <th className="px-4 py-3 font-sans text-[9px] uppercase tracking-[0.18em]">
                        Balance
                      </th>
                    </tr>
                  </thead>
                  <tbody className="text-xs">
                    {yearly.map((row) => (
                      <tr key={row.year} className="border-b border-midnight/10">
                        <td className="px-4 py-3 font-display text-lg text-midnight">
                          {row.year}
                        </td>
                        <td className="px-4 py-3 text-charcoal/75">
                          {formatInr(row.principalPaid)}
                        </td>
                        <td className="px-4 py-3 text-charcoal/75">
                          {formatInr(row.interestPaid)}
                        </td>
                        <td className="px-4 py-3 text-charcoal/75">
                          {formatInr(row.closingBalance)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="mt-9">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="font-display text-2xl text-midnight">
                  Amortization schedule
                </h3>
                <p className="mt-2 text-xs text-charcoal/60">
                  Month-by-month reducing balance. The final payment closes the
                  loan exactly.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="emi-schedule-year">Year</Label>
                <Select
                  id="emi-schedule-year"
                  value={String(selectedYear)}
                  onChange={(event) => setScheduleYear(event.target.value)}
                  className="h-10 w-28"
                >
                  {Array.from({ length: maxYear }, (_, index) => index + 1).map(
                    (year) => (
                      <option key={year} value={year}>
                        Year {year}
                      </option>
                    ),
                  )}
                </Select>
                <Button
                  type="button"
                  variant="dark"
                  size="sm"
                  onClick={downloadSchedule}
                >
                  <Download aria-hidden="true" className="h-3.5 w-3.5" />
                  CSV
                </Button>
              </div>
            </div>

            <div className="mt-5 overflow-x-auto border border-midnight/12">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead className="bg-[#f1ece3]">
                  <tr>
                    {["Month", "Opening", "EMI", "Principal", "Interest", "Closing"].map(
                      (heading) => (
                        <th
                          key={heading}
                          className="px-4 py-3 font-sans text-[9px] uppercase tracking-[0.18em] text-stone"
                        >
                          {heading}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="text-xs">
                  {yearRows.map((row) => (
                    <tr
                      key={row.month}
                      className="border-b border-midnight/10"
                      data-final-month={row.month === result.months ? "true" : undefined}
                    >
                      <td className="px-4 py-3 font-display text-lg text-midnight">
                        {row.month}
                      </td>
                      <td className="px-4 py-3 text-charcoal/75">
                        {formatInr(row.openingBalance)}
                      </td>
                      <td className="px-4 py-3 text-charcoal/75">
                        {formatInr(row.emi)}
                      </td>
                      <td className="px-4 py-3 text-charcoal/75">
                        {formatInr(row.principalComponent)}
                      </td>
                      <td className="px-4 py-3 text-charcoal/75">
                        {formatInr(row.interestComponent)}
                      </td>
                      <td className="px-4 py-3 text-charcoal/75">
                        {formatInr(row.closingBalance)}
                        {row.month === result.months ? (
                          <span className="ml-2 inline-flex items-center gap-1 text-[9px] uppercase tracking-[0.14em] text-[#5f7d5a]">
                            <CheckCircle2 aria-hidden="true" className="h-3 w-3" />
                            Closed
                          </span>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-xs leading-6 text-charcoal/60">
          <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
          Calculations use the standard reducing-balance formula on unrounded
          values. Results are estimates only and exclude taxes, registration,
          insurance, fees and lender-specific terms.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          {auth?.session ? (
            <Button
              type="button"
              variant="dark"
              onClick={() => void saveCalculation()}
            >
              Save calculation
            </Button>
          ) : (
            <Button asChild variant="dark">
              <Link href="/login">Sign in to save</Link>
            </Button>
          )}
          <Button type="button" variant="outline" onClick={reset}>
            <RotateCcw aria-hidden="true" className="h-4 w-4" />
            Reset calculator
          </Button>
        </div>
      </div>

      {saveNotice ? (
        <p role="status" className="mt-4 text-xs leading-6 text-charcoal/65">
          {saveNotice}
        </p>
      ) : null}

      {selectedListingId ? (
        <p className="mt-4 text-xs text-stone">
          Prefer another property? Use the property selector above, or open the
          <Link
            href={getEmiUrl(selectedListingId)}
            className="ml-1 underline underline-offset-4 hover:text-midnight"
          >
            dedicated calculator link
          </Link>
          .
        </p>
      ) : null}
    </div>
  );
}

export default EmiCalculatorPanel;