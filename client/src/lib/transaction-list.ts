import { dayKey } from "./format";
import type { Transaction } from "./types";

export function deduplicateTransactions(transactions: Transaction[]): Transaction[] {
  const seen = new Set<string>();
  return transactions.filter((transaction) => {
    if (seen.has(transaction.id)) return false;
    seen.add(transaction.id);
    return true;
  });
}

export function groupTransactionsByDay(
  transactions: Transaction[]
): [string, Transaction[]][] {
  const groups = new Map<string, Transaction[]>();
  for (const transaction of transactions) {
    const key = dayKey(transaction.date);
    const group = groups.get(key);
    if (group) group.push(transaction);
    else groups.set(key, [transaction]);
  }
  return Array.from(groups.entries());
}

export function calculateNetFlow(transactions: Transaction[]): number {
  return transactions.reduce(
    (sum, transaction) =>
      sum +
      (transaction.type === "income" || transaction.type === "reimbursement"
        ? transaction.amount
        : transaction.type === "expense"
        ? -transaction.amount
        : 0),
    0
  );
}
