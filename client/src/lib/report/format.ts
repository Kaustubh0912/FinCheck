import type { Transaction } from "../types";

export type RGB = [number, number, number];

export const INK: RGB = [28, 27, 24];
export const GREEN: RGB = [31, 81, 50];
export const MUTED: RGB = [140, 136, 124];
export const LINE: RGB = [214, 208, 193];
export const INC: RGB = [44, 110, 73];
export const EXP: RGB = [162, 59, 46];

export function money(minor: number, currency: string): string {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    currencyDisplay: "code",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(minor / 100);
}

export function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function cap(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function truncate(value: string, limit: number): string {
  return value.length > limit ? value.slice(0, limit) + "..." : value;
}

// jsPDF's built-in Helvetica/Times fonts use WinAnsi (CP1252) encoding,
// which does not include U+2192, so use ASCII " -> " instead.
export function accountText(transaction: Transaction): string {
  if (transaction.type === "transfer" || transaction.type === "saving") {
    return `${transaction.fromAccount?.name ?? "?"} -> ${transaction.toAccount?.name ?? "?"}`;
  }
  if (transaction.type === "income" || transaction.type === "reimbursement") {
    return transaction.toAccount?.name ?? "?";
  }
  return transaction.fromAccount?.name ?? "?";
}
