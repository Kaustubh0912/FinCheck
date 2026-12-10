import autoTable from "jspdf-autotable";
import type { Summary, Transaction } from "../types";
import type { ReportContext } from "./context";
import { accountText, cap, EXP, fmtDate, INC, INK, LINE, money, MUTED, truncate } from "./format";

export function drawInvestmentsTable(
  ctx: ReportContext,
  transactions: Transaction[],
  summary: Summary
) {
  const investments = transactions.filter(
    (t) => t.excludeFromBudget && (t.type === "expense" || t.type === "saving")
  );
  if (investments.length === 0) return;

  const { doc, margin: M, currency: cur, headStyles, baseBody } = ctx;
  ctx.checkPageBreak(120);
  ctx.sectionTitle("Other Expenditures (Excluded from Budget)");
  autoTable(doc, {
    startY: ctx.y,
    margin: { left: M, right: M },
    theme: "plain",
    head: [["Date", "Description", "Account", "Category", "Amount"]],
    body: investments.map((t) => [
      fmtDate(t.date),
      truncate(t.note || t.category?.name || cap(t.type), 30),
      accountText(t),
      t.type === "transfer" || t.type === "saving" ? cap(t.type) : (t.category?.name ?? "-"),
      money(t.amount, cur),
    ]),
    foot: [[{ content: "Total Investments", colSpan: 4 }, money(summary.investment, cur)]],
    headStyles,
    bodyStyles: { ...baseBody, fontSize: 9 },
    footStyles: {
      font: "helvetica",
      fontStyle: "bold",
      fontSize: 9.5,
      textColor: INK,
      lineColor: LINE,
      lineWidth: { top: 1 },
    },
    columnStyles: {
      0: { cellWidth: 64, textColor: MUTED },
      4: { halign: "right", font: "times", fontStyle: "bold" },
    },
    didParseCell: (data) => {
      if (data.section === "head" && data.column.index === 4) {
        data.cell.styles.halign = "right";
      }
      if (data.section === "body" && data.column.index === 1) {
        data.cell.styles.textColor = INK;
      }
      if (data.section === "foot" && data.column.index === 1) {
        data.cell.styles.halign = "right";
        data.cell.styles.font = "times";
      }
    },
  });
  ctx.advanceAfterAutoTable(36);
}

export function drawTransactionLedger(
  ctx: ReportContext,
  transactions: Transaction[],
  periodLabel: string
) {
  const { doc, margin: M, currency: cur, headStyles, baseBody } = ctx;
  ctx.checkPageBreak(100);
  ctx.sectionTitle(`Transaction Ledger — ${periodLabel}`);
  autoTable(doc, {
    startY: ctx.y,
    margin: { left: M, right: M },
    theme: "plain",
    head: [["Date", "Description", "Account", "Category", "Amount"]],
    body: transactions.length
      ? transactions.map((t) => [
          fmtDate(t.date),
          (t.excludeFromBudget ? "[INV] " : "") +
            truncate(t.note || t.category?.name || cap(t.type), t.excludeFromBudget ? 24 : 30),
          accountText(t),
          t.type === "transfer" || t.type === "saving" ? cap(t.type) : (t.category?.name ?? "-"),
          `${t.type === "income" || t.type === "reimbursement" ? "+" : t.type === "expense" ? "-" : ""}${money(t.amount, cur)}`,
        ])
      : [["", "No transactions in this period.", "", "", ""]],
    headStyles,
    bodyStyles: { ...baseBody, fontSize: 9 },
    columnStyles: {
      0: { cellWidth: 64, textColor: MUTED },
      4: { halign: "right", font: "times", fontStyle: "bold" },
    },
    didParseCell: (data) => {
      if (data.section === "head" && data.column.index === 4) {
        data.cell.styles.halign = "right";
      }
      if (data.section === "body" && data.column.index === 4 && transactions.length) {
        const t = transactions[data.row.index];
        if (t?.type === "income" || t?.type === "reimbursement") data.cell.styles.textColor = INC;
        else if (t?.type === "expense") data.cell.styles.textColor = EXP;
      }
    },
  });
}

export function drawPageFooters(ctx: ReportContext, userName: string) {
  const { doc, pageW, pageH, margin: M } = ctx;
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(`FinCheck · ${userName || ""}`, M, pageH - 24);
    doc.text(`Page ${i} of ${pages}`, pageW - M, pageH - 24, { align: "right" });
  }
}
