import { EmiCalculatorPanel } from "@/components/emi/emi-calculator-panel";

/**
 * Property-page wrapper around the shared Phase 07 calculator.
 * The full standalone experience is available at /emi-calculator.
 */
export function EmiCalculator({
  priceInr,
  listingId = null,
}: {
  priceInr: number;
  listingId?: string | null;
}) {
  if (listingId) {
    return <EmiCalculatorPanel initialListingId={listingId} />;
  }

  return (
    <div className="border border-midnight/15 bg-white p-6 sm:p-8">
      <p className="font-sans text-[10px] uppercase tracking-[0.26em] text-stone">
        Illustrative estimate
      </p>
      <p className="mt-3 font-display text-3xl text-midnight">
        {new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 0,
        }).format(priceInr)}
      </p>
      <EmiCalculatorPanel initialListingId={null} />
    </div>
  );
}

export default EmiCalculator;