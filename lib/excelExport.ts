import { format } from "date-fns";
import * as XLSX from "xlsx";
import { totalItemsInForm } from "@/lib/dashboard-form-utils";
import type { MaterialIssueForm } from "@/types";

export const EXCEL_COMPANY_NAME = "PRIME GATE";
export const EXCEL_COMPANY_TAGLINE = "Material issue & logistics";

function exportTimestamp(): string {
  return format(new Date(), "yyyyMMdd-HHmmss");
}

function defaultFilename(prefix: string): string {
  return `${prefix}-${exportTimestamp()}.xlsx`;
}

/** Apply column widths (character units). */
function setColWidths(ws: XLSX.WorkSheet, widths: number[]) {
  ws["!cols"] = widths.map((wch) => ({ wch }));
}

function mergeRow(ws: XLSX.WorkSheet, row: number, c0: number, c1: number) {
  const merges = ws["!merges"] ?? [];
  merges.push({ s: { r: row, c: c0 }, e: { r: row, c: c1 } });
  ws["!merges"] = merges;
}

function padRow(len: number, first: string, rest = ""): string[] {
  const row = Array(len).fill(rest);
  row[0] = first;
  return row;
}

/** Summary field/value pairs for one form (all stored fields). */
function formFieldRows(form: MaterialIssueForm): [string, string][] {
  return [
    ["Form ID", form.id],
    ["Date", form.date],
    ["Project", form.project],
    ["Site ID / Work order", form.siteId],
    ["Receiver company", form.receiverCompany],
    ["Receiver name", form.receiverName],
    ["MI FROM (location)", form.miFrom ?? ""],
    ["Requested by", form.requestedBy],
    ["Sent through", form.sentThrough],
    ["Contact number", form.contactNumber],
    ["Vehicle number", form.vehicleNumber],
    ["Issued by", form.issuedBy],
    ["Issued by date", form.issuedByDate ?? ""],
    ["Received by", form.receivedBy],
    ["Received ID #", form.receivedById ?? ""],
    ["Received mobile #", form.receivedByMobile ?? ""],
    ["Received date", form.receivedByDate ?? ""],
    ["Status", form.status ?? ""],
    ["Items total (qty sum)", String(totalItemsInForm(form))],
    ["Created at", form.createdAt],
    ["Updated at", form.updatedAt ?? ""],
    ["Updated by", form.updatedBy ?? ""],
    ["Updated by email", form.updatedByEmail ?? ""],
  ];
}

/**
 * Export a single material issue form to `.xlsx`.
 * Uses SheetJS column widths and merges; note that the community `xlsx` build
 * does not persist rich cell styles (fills/fonts) in the output file — layout
 * and widths provide the formatting.
 */
export function exportFormToExcel(
  formData: MaterialIssueForm,
  filename?: string
) {
  const wb = XLSX.utils.book_new();
  const colCount = 2;

  const summaryAoa: string[][] = [];
  summaryAoa.push(padRow(colCount, EXCEL_COMPANY_NAME, ""));
  summaryAoa.push(padRow(colCount, EXCEL_COMPANY_TAGLINE, ""));
  summaryAoa.push(
    padRow(
      colCount,
      `Generated ${new Date().toLocaleString()} · Form: ${formData.id}`,
      ""
    )
  );
  summaryAoa.push([]);
  summaryAoa.push(["Field", "Value"]);
  for (const [k, v] of formFieldRows(formData)) {
    summaryAoa.push([k, v]);
  }

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryAoa);
  mergeRow(wsSummary, 0, 0, colCount - 1);
  mergeRow(wsSummary, 1, 0, colCount - 1);
  mergeRow(wsSummary, 2, 0, colCount - 1);
  setColWidths(wsSummary, [28, 72]);
  XLSX.utils.book_append_sheet(wb, wsSummary, "Summary");

  const itemCols = 6;
  const itemsAoa: string[][] = [];
  itemsAoa.push(padRow(itemCols, EXCEL_COMPANY_NAME, ""));
  itemsAoa.push(
    padRow(itemCols, `Line items — ${formData.project || "Form"}`, "")
  );
  itemsAoa.push([]);
  itemsAoa.push([
    "S/N",
    "Item code",
    "Item description",
    "QTY",
    "Unit",
    "Remarks",
  ]);
  const items = formData.items?.length ? formData.items : [];
  if (items.length === 0) {
    itemsAoa.push(["—", "No line items", "", "", "", ""]);
  } else {
    for (const row of items) {
      itemsAoa.push([
        String(row.sn),
        row.itemCode,
        row.itemDescription,
        String(row.qty),
        row.unit,
        row.remarks ?? "",
      ]);
    }
  }

  const wsItems = XLSX.utils.aoa_to_sheet(itemsAoa);
  mergeRow(wsItems, 0, 0, itemCols - 1);
  mergeRow(wsItems, 1, 0, itemCols - 1);
  setColWidths(wsItems, [6, 16, 44, 10, 10, 28]);
  const headerRowIndex = 3;
  wsItems["!autofilter"] = {
    ref: `A${headerRowIndex + 1}:F${itemsAoa.length}`,
  };
  XLSX.utils.book_append_sheet(wb, wsItems, "Line items");

  XLSX.writeFile(
    wb,
    filename ?? defaultFilename(`prime-gate-form-${formData.id.slice(0, 10)}`),
    { bookType: "xlsx" }
  );
}

const LIST_HEADERS = [
  "Form ID",
  "Date",
  "Receiver",
  "Project",
  "Items count",
  "Status",
  "Site ID",
  "Created at",
  "Updated at",
] as const;

/**
 * Export many forms to one workbook (`Forms` sheet) with branding and column widths.
 */
export function exportFormsToExcel(
  formsArray: MaterialIssueForm[],
  filename?: string
) {
  const colCount = LIST_HEADERS.length;
  const aoa: string[][] = [];
  aoa.push(padRow(colCount, EXCEL_COMPANY_NAME, ""));
  aoa.push(padRow(colCount, `${EXCEL_COMPANY_TAGLINE} — export`, ""));
  aoa.push(
    padRow(
      colCount,
      `Generated ${new Date().toLocaleString()} · Records: ${formsArray.length}`,
      ""
    )
  );
  aoa.push([]);
  aoa.push([...LIST_HEADERS]);
  for (const f of formsArray) {
    aoa.push([
      f.id,
      f.date,
      f.receiverName ?? "",
      f.project ?? "",
      String(totalItemsInForm(f)),
      f.status ?? "",
      f.siteId ?? "",
      f.createdAt ?? "",
      f.updatedAt ?? "",
    ]);
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  mergeRow(ws, 0, 0, colCount - 1);
  mergeRow(ws, 1, 0, colCount - 1);
  mergeRow(ws, 2, 0, colCount - 1);
  setColWidths(ws, [38, 14, 22, 26, 12, 12, 18, 22, 22]);
  const headerRow = 4;
  ws["!autofilter"] = {
    ref: `A${headerRow + 1}:I${aoa.length}`,
  };

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Forms");
  XLSX.writeFile(wb, filename ?? defaultFilename("prime-gate-forms"), {
    bookType: "xlsx",
  });
}
