import { format } from "date-fns";
import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { totalItemsInForm } from "@/lib/dashboard-form-utils";
import type { MaterialIssueForm } from "@/types";

function clip(s: string, max: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max - 1)}…`;
}

export type ReportPdfAppendix = {
  daily: { label: string; count: number }[];
  topReceivers: { label: string; count: number }[];
  mostItems: { itemCode: string; itemDescription: string; qty: number }[];
  byCategory: { category: string; qty: number }[];
};

/**
 * Build a multi-section PDF: summary, forms table, and text summaries for charts.
 */
export function downloadReportPdf(
  from: string,
  to: string,
  forms: MaterialIssueForm[],
  appendix: ReportPdfAppendix
): void {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  let y = 14;

  doc.setFontSize(16);
  doc.text("PRIME GATE — Material issue report", 14, y);
  y += 8;
  doc.setFontSize(10);
  doc.setTextColor(80);
  doc.text(
    `Period: ${from} to ${to} · Generated ${format(new Date(), "yyyy-MM-dd HH:mm")}`,
    14,
    y
  );
  y += 6;
  doc.setTextColor(0);

  const totalQty = forms.reduce((s, f) => s + totalItemsInForm(f), 0);
  doc.setFontSize(11);
  doc.text(`Forms in period: ${forms.length}`, 14, y);
  y += 5;
  doc.text(`Total issued quantity (sum of line QTY): ${totalQty}`, 14, y);
  y += 8;

  doc.setFontSize(10);
  doc.text("Forms per day (counts):", 14, y);
  y += 4;
  doc.setFontSize(8);
  const dailyLine = appendix.daily
    .filter((d) => d.count > 0)
    .map((d) => `${d.label}: ${d.count}`)
    .join(" · ");
  const dailyChunks = doc.splitTextToSize(
    dailyLine || "No activity in range.",
    pageW - 28
  );
  doc.text(dailyChunks, 14, y);
  y += dailyChunks.length * 3.5 + 4;

  doc.setFontSize(10);
  doc.text("Top receivers:", 14, y);
  y += 4;
  doc.setFontSize(8);
  const recvLines = appendix.topReceivers
    .map((r) => `${clip(r.label, 60)} (${r.count})`)
    .join(" · ");
  const recvChunks = doc.splitTextToSize(recvLines || "—", pageW - 28);
  doc.text(recvChunks, 14, y);
  y += recvChunks.length * 3.5 + 4;

  doc.setFontSize(10);
  doc.text("Most issued items (code / qty):", 14, y);
  y += 4;
  doc.setFontSize(8);
  const itemLines = appendix.mostItems
    .map(
      (m) =>
        `${clip(m.itemCode, 16)} / ${clip(m.itemDescription, 36)} → ${m.qty}`
    )
    .join("\n");
  const itemChunks = doc.splitTextToSize(itemLines || "—", pageW - 28);
  doc.text(itemChunks, 14, y);
  y += itemChunks.length * 3.5 + 4;

  doc.setFontSize(10);
  doc.text("Items by category (code prefix or unit):", 14, y);
  y += 4;
  doc.setFontSize(8);
  const catLines = appendix.byCategory
    .map((c) => `${clip(c.category, 20)}: ${c.qty}`)
    .join(" · ");
  const catChunks = doc.splitTextToSize(catLines || "—", pageW - 28);
  doc.text(catChunks, 14, y);
  y += catChunks.length * 3.5 + 8;

  doc.setFontSize(11);
  doc.text("Forms list", 14, y);
  y += 2;

  const body =
    forms.length > 0
      ? forms.map((f) => [
          clip(f.id, 28),
          clip(formEffectiveDateForPdf(f), 12),
          clip(f.receiverName ?? "", 22),
          clip(f.project ?? "", 18),
          String(totalItemsInForm(f)),
          clip(f.status ?? "", 10),
        ])
      : [["—", "—", "No forms", "—", "0", "—"]];

  autoTable(doc, {
    startY: y,
    head: [["Form ID", "Date", "Receiver", "Project", "Qty sum", "Status"]],
    body,
    styles: { fontSize: 7, cellPadding: 1 },
    headStyles: { fillColor: [39, 39, 42] },
    margin: { left: 14, right: 14 },
  });

  doc.save(`prime-gate-report-${from}-to-${to}.pdf`);
}

function formEffectiveDateForPdf(form: MaterialIssueForm): string {
  const d = form.date?.trim();
  if (d) return d.slice(0, 10);
  if (form.createdAt) return form.createdAt.slice(0, 10);
  return "";
}
