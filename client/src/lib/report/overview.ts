import autoTable from "jspdf-autotable";
import type { Summary } from "../types";
import type { ReportContext } from "./context";
import { cap, EXP, GREEN, INC, INK, LINE, money, MUTED, type RGB } from "./format";

export function drawMasthead(
  ctx: ReportContext,
  userName: string,
  periodLabel: string,
  generatedAt: string
) {
  const { doc, pageW, margin: M } = ctx;
  doc.setFont("times", "bold");
  doc.setFontSize(28);
  doc.setTextColor(...INK);
  doc.text("FinCheck", M, ctx.y);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text("FINANCIAL REPORT", M, ctx.y + 18);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...INK);
  doc.text(userName || "Account holder", pageW - M, ctx.y - 10, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text(`Period: ${periodLabel}`, pageW - M, ctx.y + 4, { align: "right" });
  doc.text(`Generated ${generatedAt}`, pageW - M, ctx.y + 16, { align: "right" });

  ctx.y += 32;
  doc.setDrawColor(...GREEN);
  doc.setLineWidth(1.5);
  doc.line(M, ctx.y, pageW - M, ctx.y);
  ctx.y += 28;
}

export function drawSummaryMetrics(ctx: ReportContext, summary: Summary) {
  const { doc, pageW, margin: M, currency: cur } = ctx;
  const closingBalance = summary.closingBalance;
  const net = closingBalance - summary.openingBalance;
  const metrics: { label: string; value: string; color: RGB }[] = [
    { label: "OPENING", value: money(summary.openingBalance, cur), color: INK },
    { label: "INCOME", value: money(summary.income, cur), color: INC },
    { label: "EXPENSES", value: money(summary.expense, cur), color: EXP },
    { label: "OTHER", value: money(summary.investment, cur), color: MUTED },
    { label: "NET FLOW", value: money(net, cur), color: net >= 0 ? INC : EXP },
    { label: "CLOSING", value: money(closingBalance, cur), color: INK },
  ];
  const colW = (pageW - 2 * M) / 3;
  metrics.forEach((m, i) => {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const x = M + col * colW;
    const currentY = ctx.y + row * 36;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(m.label, x, currentY);

    doc.setFont("times", "bold");
    doc.setFontSize(14);
    doc.setTextColor(...m.color);
    doc.text(m.value, x, currentY + 16);
  });
  ctx.y += 80;
}

export function drawBudgetHealth(
  ctx: ReportContext,
  monthlyBudget: number | null | undefined,
  summary: Summary
) {
  if (!monthlyBudget) return;
  const { doc, pageW, margin: M, currency: cur } = ctx;

  ctx.checkPageBreak(80);
  ctx.sectionTitle("Budget Health");

  const fromDate = new Date(summary.range.from);
  const toDate = new Date(summary.range.to);
  const now = new Date();

  const totalDays = new Date(fromDate.getFullYear(), fromDate.getMonth() + 1, 0).getDate();
  const rangeEnd = now <= toDate ? now : toDate;
  const daysElapsed = Math.max(1, Math.floor((rangeEnd.getTime() - fromDate.getTime()) / 86400000) + 1);
  const expectedSpend = (monthlyBudget / totalDays) * daysElapsed;
  const isOverPace = summary.expense > expectedSpend;
  const paceDiff = Math.abs(summary.expense - expectedSpend);

  const availW = pageW - 2 * M;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...INK);
  doc.text(`Monthly Budget: ${money(monthlyBudget, cur)}`, M, ctx.y);
  ctx.y += 16;

  const paceLine = isOverPace
    ? `Over pace by ${money(paceDiff, cur)}. Projected full-month spend: ${money(Math.round((summary.expense / daysElapsed) * totalDays), cur)}.`
    : `Under pace by ${money(paceDiff, cur)}. Doing great!`;

  doc.setTextColor(isOverPace ? EXP[0] : INC[0], isOverPace ? EXP[1] : INC[1], isOverPace ? EXP[2] : INC[2]);
  const paceLines = doc.splitTextToSize(paceLine, availW);
  doc.text(paceLines, M, ctx.y);
  ctx.y += paceLines.length * 14 + 26;
}

export function drawAccountsTable(ctx: ReportContext, summary: Summary) {
  const { doc, margin: M, currency: cur, headStyles, baseBody } = ctx;
  const accts = summary.accounts.filter((a) => !a.archived && a.type !== "savings");

  ctx.sectionTitle("Accounts");
  autoTable(doc, {
    startY: ctx.y,
    margin: { left: M, right: M },
    theme: "plain",
    head: [["Account", "Type", "Balance"]],
    body: accts.map((a) => [a.name, cap(a.type), money(a.periodBalance ?? a.balance, cur)]),
    foot: [
      [
        { content: "Total (excluding savings)", colSpan: 2 },
        money(accts.reduce((sum, a) => sum + (a.periodBalance ?? a.balance), 0), cur),
      ],
    ],
    headStyles,
    bodyStyles: baseBody,
    footStyles: {
      font: "helvetica",
      fontStyle: "bold",
      fontSize: 9.5,
      textColor: INK,
      lineColor: LINE,
      lineWidth: { top: 1 },
    },
    columnStyles: {
      2: { halign: "right", font: "times", fontStyle: "bold" },
    },
  });
  ctx.advanceAfterAutoTable(36);
}
