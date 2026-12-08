import type { Summary } from "../types";
import type { ReportContext } from "./context";
import { GREEN, INK, LINE, money, MUTED, truncate } from "./format";

export function drawSavingsGoals(ctx: ReportContext, summary: Summary) {
  const goals = summary.accounts.filter((a) => !a.archived && a.type === "savings" && (a.goalTarget || 0) > 0);
  if (goals.length === 0) return;

  const { doc, pageW, margin: M, currency: cur } = ctx;
  ctx.checkPageBreak(100);
  ctx.sectionTitle("Savings Goals");

  goals.forEach((goal) => {
    ctx.checkPageBreak(48);
    const target = goal.goalTarget || 1;
    const balance = goal.periodBalance ?? goal.balance;
    const progress = Math.min(100, Math.max(0, (balance / target) * 100));

    const labelY = ctx.y;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(...INK);
    doc.text(goal.name, M, labelY);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text(`${Math.round(progress)}%`, M + 140, labelY);

    doc.setFont("times", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...INK);
    doc.text(`${money(balance, cur)} of ${money(target, cur)}`, pageW - M, labelY, { align: "right" });

    ctx.y += 10;

    const barX = M;
    const barMaxW = pageW - 2 * M;
    doc.setFillColor(...LINE);
    doc.roundedRect(barX, ctx.y, barMaxW, 6, 2, 2, "F");

    const w = Math.max(2, (progress / 100) * barMaxW);
    doc.setFillColor(...GREEN);
    doc.roundedRect(barX, ctx.y, w, 6, 2, 2, "F");

    ctx.y += 30;
  });

  ctx.y += 10;
}

export function drawCategorySpending(ctx: ReportContext, summary: Summary) {
  if (summary.expense <= 0 || !summary.byCategory.length) return;

  const { doc, pageW, margin: M, currency: cur } = ctx;
  ctx.checkPageBreak(120);
  ctx.sectionTitle("Spending by Category");

  const cats = summary.byCategory.slice(0, 8);
  const maxAmt = Math.max(...cats.map((c) => c.amount));
  const barX = M + 110;
  const barMaxW = pageW - M - barX - 110;
  const pctX = barX + barMaxW + 6;

  cats.forEach((c) => {
    ctx.checkPageBreak(26);
    const pct = Math.round((c.amount / summary.expense) * 100);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(...INK);
    doc.text(truncate(c.name, 18), M, ctx.y + 7);

    doc.setFillColor(...LINE);
    doc.roundedRect(barX, ctx.y, barMaxW, 7, 2, 2, "F");

    const w = Math.max(2, (c.amount / maxAmt) * barMaxW);
    doc.setFillColor(...GREEN);
    doc.roundedRect(barX, ctx.y, w, 7, 2, 2, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(`${pct}%`, pctX, ctx.y + 7);

    doc.setFont("times", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...INK);
    doc.text(money(c.amount, cur), pageW - M, ctx.y + 7, { align: "right" });

    ctx.y += 24;
  });
  ctx.y += 14;
}
