"use client";

import { useMemo, useState } from "react";
import { Calculator, Info } from "lucide-react";

import { Input, Select } from "@/components/ui/form-controls";
import { Label } from "@/components/ui/form-primitives";
import { calculateDownPayment, calculateEmi } from "@/lib/emi";
import { formatInr } from "@/lib/utils";

export function EmiCalculator({ priceInr }: { priceInr: number }) {
  const [downPaymentPercent, setDownPaymentPercent] = useState(20);
  const [annualRate, setAnnualRate] = useState(8.75);
  const [tenureYears, setTenureYears] = useState(20);

  const downPayment = calculateDownPayment(priceInr, downPaymentPercent);
  const principal = Math.max(0, priceInr - downPayment);
  const result = useMemo(
    () => calculateEmi(principal, annualRate, tenureYears),
    [annualRate, principal, tenureYears],
  );

  return (
    <div className="border border-midnight/15 bg-white p-6 sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-stone">
            Illustrative EMI calculator
          </p>
          <h3 className="mt-3 font-display text-3xl text-midnight">
            Plan with clarity.
          </h3>
        </div>
        <Calculator aria-hidden="true" className="h-6 w-6 text-champagne" />
      </div>

      <div className="mt-7 grid gap-5 sm:grid-cols-3">
        <div>
          <Label htmlFor="emi-down-payment">Down payment (%)</Label>
          <Input
            id="emi-down-payment"
            type="number"
            min={0}
            max={100}
            step={1}
            value={downPaymentPercent}
            onChange={(event) =>
              setDownPaymentPercent(
                Math.min(100, Math.max(0, Number(event.target.value) || 0)),
              )
            }
            className="mt-2"
          />
          <p className="mt-2 text-xs text-stone">{formatInr(downPayment)}</p>
        </div>
        <div>
          <Label htmlFor="emi-rate">Interest rate (% p.a.)</Label>
          <Input
            id="emi-rate"
            type="number"
            min={0}
            max={30}
            step={0.05}
            value={annualRate}
            onChange={(event) =>
              setAnnualRate(
                Math.min(30, Math.max(0, Number(event.target.value) || 0)),
              )
            }
            className="mt-2"
          />
          <p className="mt-2 text-xs text-stone">Sample assumption only</p>
        </div>
        <div>
          <Label htmlFor="emi-tenure">Tenure</Label>
          <Select
            id="emi-tenure"
            value={tenureYears}
            onChange={(event) => setTenureYears(Number(event.target.value))}
            className="mt-2"
          >
            {[5, 10, 15, 20, 25, 30].map((years) => (
              <option key={years} value={years}>
                {years} years
              </option>
            ))}
          </Select>
          <p className="mt-2 text-xs text-stone">{result.months} monthly payments</p>
        </div>
      </div>

      <dl className="mt-8 grid gap-6 border-t border-midnight/15 pt-7 sm:grid-cols-3">
        <div>
          <dt className="font-sans text-[9px] uppercase tracking-[0.24em] text-stone">
            Monthly EMI
          </dt>
          <dd className="mt-2 font-display text-4xl text-midnight">
            {formatInr(Math.round(result.monthlyEmi))}
          </dd>
        </div>
        <div>
          <dt className="font-sans text-[9px] uppercase tracking-[0.24em] text-stone">
            Total interest
          </dt>
          <dd className="mt-2 font-display text-3xl text-charcoal">
            {formatInr(Math.round(result.totalInterest))}
          </dd>
        </div>
        <div>
          <dt className="font-sans text-[9px] uppercase tracking-[0.24em] text-stone">
            Total payment
          </dt>
          <dd className="mt-2 font-display text-3xl text-charcoal">
            {formatInr(Math.round(result.totalPayment))}
          </dd>
        </div>
      </dl>

      <p className="mt-6 flex items-start gap-2 text-xs leading-6 text-charcoal/60">
        <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
        This estimate uses a standard reducing-balance formula on the
        indicative fictional price of {formatInr(priceInr)}. It excludes taxes,
        registration, maintenance, insurance and lender fees. It is not a loan
        offer, sanction, financial advice or a commitment by any bank.
      </p>
    </div>
  );
}

export default EmiCalculator;