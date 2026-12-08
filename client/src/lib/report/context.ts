import { jsPDF } from "jspdf";
import { INK, LINE, MUTED, type RGB } from "./format";

export interface ReportContext {
  doc: jsPDF;
  pageW: number;
  pageH: number;
  margin: number;
  currency: string;
  y: number;
  headStyles: {
    font: string;
    fontStyle: "bold";
    fontSize: number;
    textColor: RGB;
    lineColor: RGB;
    lineWidth: { bottom: number };
  };
  baseBody: {
    font: string;
    fontSize: number;
    textColor: RGB;
    cellPadding: { top: number; bottom: number; left: number; right: number };
    lineColor: RGB;
    lineWidth: { bottom: number };
  };
  sectionTitle: (text: string) => void;
  checkPageBreak: (needed: number) => void;
  advanceAfterAutoTable: (gap?: number) => void;
}

export function createReportContext(currency: string): ReportContext {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 42;

  const ctx: ReportContext = {
    doc,
    pageW,
    pageH,
    margin,
    currency,
    y: 58,
    headStyles: {
      font: "helvetica",
      fontStyle: "bold",
      fontSize: 8.5,
      textColor: MUTED,
      lineColor: LINE,
      lineWidth: { bottom: 1 },
    },
    baseBody: {
      font: "helvetica",
      fontSize: 9.5,
      textColor: INK,
      cellPadding: { top: 7, bottom: 7, left: 2, right: 2 },
      lineColor: [240, 237, 229],
      lineWidth: { bottom: 0.5 },
    },
    sectionTitle(text: string) {
      if (ctx.y > pageH - 120) {
        doc.addPage();
        ctx.y = 58;
      }
      doc.setFont("times", "bold");
      doc.setFontSize(13);
      doc.setTextColor(...INK);
      doc.text(text, margin, ctx.y);
      ctx.y += 28;
    },
    checkPageBreak(needed: number) {
      if (ctx.y + needed > pageH - 60) {
        doc.addPage();
        ctx.y = 58;
      }
    },
    advanceAfterAutoTable(gap = 36) {
      ctx.y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + gap;
    },
  };

  return ctx;
}
