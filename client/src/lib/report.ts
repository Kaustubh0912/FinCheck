import { jsPDF } from "jspdf";
import type { Summary, Transaction, Split } from "./types";
import { createReportContext } from "./report/context";
import { drawAccountsTable, drawBudgetHealth, drawMasthead, drawSummaryMetrics } from "./report/overview";
import { drawCategorySpending, drawSavingsGoals } from "./report/charts";
import { drawInvestmentsTable, drawPageFooters, drawSplitsTable, drawTransactionLedger } from "./report/tables";

export interface ReportOptions {
  user: { name: string; currency: string; monthlyBudget?: number | null };
  summary: Summary;
  transactions: Transaction[];
  splits: Split[];
  periodLabel: string;
}

export function buildReportDoc(opts: ReportOptions): jsPDF {
  const { user, summary, transactions, splits, periodLabel } = opts;
  const cur = user.currency || "INR";
  const generatedAt = new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
  const ctx = createReportContext(cur);

  drawMasthead(ctx, user.name, periodLabel, generatedAt);
  drawSummaryMetrics(ctx, summary);
  drawBudgetHealth(ctx, user.monthlyBudget, summary);
  drawAccountsTable(ctx, summary);
  drawSavingsGoals(ctx, summary);
  drawCategorySpending(ctx, summary);
  drawInvestmentsTable(ctx, transactions, summary);
  drawSplitsTable(ctx, splits, periodLabel);
  drawTransactionLedger(ctx, transactions, periodLabel);
  drawPageFooters(ctx, user.name);

  return ctx.doc;
}

export function generateReport(opts: ReportOptions): void {
  buildReportDoc(opts).save(`fincheck-report-${new Date().toISOString().slice(0, 7)}.pdf`);
}
