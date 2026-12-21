export function calculateEmi(
  principalInr: number,
  annualRatePercent: number,
  tenureYears: number,
): {
  monthlyEmi: number;
  totalInterest: number;
  totalPayment: number;
  months: number;
} {
  const principal = Math.max(0, principalInr);
  const months = Math.max(1, Math.round(tenureYears * 12));
  const monthlyRate = Math.max(0, annualRatePercent) / 12 / 100;

  if (monthlyRate === 0) {
    const monthlyEmi = principal / months;
    return {
      monthlyEmi,
      totalInterest: 0,
      totalPayment: principal,
      months,
    };
  }

  const factor = Math.pow(1 + monthlyRate, months);
  const monthlyEmi = (principal * monthlyRate * factor) / (factor - 1);
  const totalPayment = monthlyEmi * months;

  return {
    monthlyEmi,
    totalInterest: Math.max(0, totalPayment - principal),
    totalPayment,
    months,
  };
}

export function calculateDownPayment(priceInr: number, percent: number): number {
  return Math.round((priceInr * Math.min(100, Math.max(0, percent))) / 100);
}
