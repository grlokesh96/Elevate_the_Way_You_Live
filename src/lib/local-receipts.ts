import type { LocalSaveReceipt } from "@/types";

const RECEIPT_KEY = "elevora-local-receipts";

export function createReceiptReference(prefix = "ELV"): string {
  const date = new Date();
  const stamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
  const random = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix}-${stamp}-${random}`;
}

export function saveLocalReceipt(
  receipt: Omit<LocalSaveReceipt, "reference" | "savedAt">,
): LocalSaveReceipt {
  const saved: LocalSaveReceipt = {
    ...receipt,
    reference:
      receipt.kind === "newsletter" ? createReceiptReference("ELV-N") : createReceiptReference("ELV-E"),
    savedAt: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    try {
      const existing = window.localStorage.getItem(RECEIPT_KEY);
      const receipts: LocalSaveReceipt[] = existing ? JSON.parse(existing) : [];
      window.localStorage.setItem(
        RECEIPT_KEY,
        JSON.stringify([saved, ...receipts].slice(0, 25)),
      );
    } catch {
      // The receipt is still shown in-memory when storage is unavailable.
    }
  }

  return saved;
}

export function getLocalReceipts(): LocalSaveReceipt[] {
  if (typeof window === "undefined") return [];

  try {
    const stored = window.localStorage.getItem(RECEIPT_KEY);
    return stored ? (JSON.parse(stored) as LocalSaveReceipt[]) : [];
  } catch {
    return [];
  }
}

export function formatReceiptDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}