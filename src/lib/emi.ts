export interface EmiResult {
  monthlyEmi: number;
  totalInterest: number;
  totalPayment: number;
  principal: number;
  months: number;
  monthlyRate: number;
}

export interface AmortizationRow {
  month: number;
  year: number;
  openingBalance: number;
  emi: number;
  principalComponent: number;
  interestComponent: number;
  closingBalance: number;
}

export interface YearlyRepaymentRow {
  year: number;
  principalPaid: number;
  interestPaid: number;
  totalPaid: number;
  closingBalance: number;
}

export interface LoanValidation {
  valid: boolean;
  errors: string[];
}

/**
 * Standard reducing-balance EMI formula.
 *
 * All calculations use unrounded values. Rounding is applied only at the
 * presentation layer. A zero-interest loan is principal divided by months.
 */
export function calculateEmi(
  principalInr: number,
  annualRatePercent: number,
  tenureYears: number,
): EmiResult {
  const principal = Math.max(0, principalInr);
  const months = Math.max(1, Math.round(tenureYears * 12));
  const annualRate = Math.max(0, annualRatePercent);
  const monthlyRate = annualRate / 12 / 100;

  if (monthlyRate === 0) {
    const monthlyEmi = principal / months;
    return {
      monthlyEmi,
      totalInterest: 0,
      totalPayment: principal,
      principal,
      months,
      monthlyRate,
    };
  }

  const factor = Math.pow(1 + monthlyRate, months);
  const monthlyEmi = (principal * monthlyRate * factor) / (factor - 1);
  const totalPayment = monthlyEmi * months;

  return {
    monthlyEmi,
    totalInterest: Math.max(0, totalPayment - principal),
    totalPayment,
    principal,
    months,
    monthlyRate,
  };
}

export function calculateDownPayment(priceInr: number, percent: number): number {
  return Math.round((priceInr * Math.min(100, Math.max(0, percent))) / 100);
}

export function clampLoanAmount(
  propertyPrice: number,
  downPayment: number,
): number {
  return Math.max(0, propertyPrice - Math.max(0, downPayment));
}

export function validateEmiInputs({
  propertyPrice,
  downPayment,
  loanAmount,
  annualRate,
  tenureYears,
}: {
  propertyPrice: number;
  downPayment: number;
  loanAmount: number;
  annualRate: number;
  tenureYears: number;
}): LoanValidation {
  const errors: string[] = [];

  if (!Number.isFinite(propertyPrice) || propertyPrice < 0) {
    errors.push("Property price must be a valid non-negative amount.");
  }
  if (!Number.isFinite(downPayment) || downPayment < 0) {
    errors.push("Down payment must be a valid non-negative amount.");
  }
  if (Number.isFinite(propertyPrice) && downPayment > propertyPrice) {
    errors.push("Down payment cannot exceed the property price.");
  }
  if (!Number.isFinite(loanAmount) || loanAmount < 0) {
    errors.push("Loan amount must be a valid non-negative amount.");
  }
  if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 50) {
    errors.push("Interest rate must be between 0% and 50% per annum.");
  }
  if (
    !Number.isFinite(tenureYears) ||
    tenureYears < 1 ||
    tenureYears > 40 ||
    !Number.isInteger(tenureYears)
  ) {
    errors.push("Loan tenure must be a whole number between 1 and 40 years.");
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Month-by-month reducing-balance amortization. The final row absorbs any
 * fractional residue so the closing balance reaches exactly zero.
 */
export function buildAmortizationSchedule(
  principalInr: number,
  annualRatePercent: number,
  tenureYears: number,
): AmortizationRow[] {
  const result = calculateEmi(principalInr, annualRatePercent, tenureYears);
  const rows: AmortizationRow[] = [];
  let balance = Math.max(0, principalInr);

  for (let month = 1; month <= result.months; month += 1) {
    const interestComponent = balance * result.monthlyRate;
    const isFinal = month === result.months;
    let principalComponent = result.monthlyEmi - interestComponent;
    let emi = result.monthlyEmi;

    if (isFinal) {
      principalComponent = balance;
      emi = principalComponent + interestComponent;
    }

    if (principalComponent > balance) {
      principalComponent = balance;
      emi = principalComponent + interestComponent;
    }

    const closingBalance = Math.max(0, balance - principalComponent);
    rows.push({
      month,
      year: Math.ceil(month / 12),
      openingBalance: balance,
      emi,
      principalComponent,
      interestComponent,
      closingBalance,
    });
    balance = closingBalance;
  }

  return rows;
}

export function buildYearlyRepayment(
  principalInr: number,
  annualRatePercent: number,
  tenureYears: number,
): YearlyRepaymentRow[] {
  const schedule = buildAmortizationSchedule(
    principalInr,
    annualRatePercent,
    tenureYears,
  );
  const years = new Map<number, YearlyRepaymentRow>();

  for (const row of schedule) {
    const existing =
      years.get(row.year) ?? {
        year: row.year,
        principalPaid: 0,
        interestPaid: 0,
        totalPaid: 0,
        closingBalance: row.closingBalance,
      };

    existing.principalPaid += row.principalComponent;
    existing.interestPaid += row.interestComponent;
    existing.totalPaid += row.emi;
    existing.closingBalance = row.closingBalance;
    years.set(row.year, existing);
  }

  return Array.from(years.values());
}

export function getPricePerSqft(priceInr: number, areaSqft: number): number {
  if (!Number.isFinite(areaSqft) || areaSqft <= 0) return 0;
  return priceInr / areaSqft;
}
