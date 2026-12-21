import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("en-IN");

/** Formats a value as Indian Rupees, for example ₹2,85,00,000. */
export function formatInr(value: number): string {
  return inrFormatter.format(value);
}

/** Formats an area using Indian digit grouping and square feet. */
export function formatAreaSqft(value: number): string {
  return `${numberFormatter.format(value)} sq. ft.`;
}

/** Formats a compact crore label for editorial use, for example ₹2.85 Cr. */
export function formatInrCrore(value: number): string {
  const crore = value / 10_000_000;
  const digits = Number.isInteger(crore) ? 0 : 2;
  return `₹${crore.toFixed(digits)} Cr`;
}