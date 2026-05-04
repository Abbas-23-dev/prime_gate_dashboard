import {
  eachDayOfInterval,
  format,
  parseISO,
  startOfDay,
} from "date-fns";
import { isPendingStatus, totalItemsInForm } from "@/lib/dashboard-form-utils";
import type { FormItem, MaterialIssueForm } from "@/types";

/** Calendar day for reporting (header `date`, else `createdAt`). */
export function formEffectiveDate(form: MaterialIssueForm): string {
  const d = form.date?.trim();
  if (d) return d.slice(0, 10);
  if (form.createdAt) return form.createdAt.slice(0, 10);
  return "";
}

export function formDateInRange(
  form: MaterialIssueForm,
  from: string,
  to: string
): boolean {
  const d = formEffectiveDate(form);
  if (!d) return false;
  if (from && d < from) return false;
  if (to && d > to) return false;
  return true;
}

export function filterFormsByDateRange(
  forms: MaterialIssueForm[],
  from: string,
  to: string
): MaterialIssueForm[] {
  return forms.filter((f) => formDateInRange(f, from, to));
}

export function computeReportSummary(forms: MaterialIssueForm[]) {
  let totalQty = 0;
  for (const f of forms) {
    totalQty += totalItemsInForm(f);
  }
  const projects = new Set<string>();
  for (const f of forms) {
    const p = f.project?.trim();
    if (p) projects.add(p);
  }
  return {
    formCount: forms.length,
    totalLineQty: totalQty,
    pendingCount: forms.filter((f) => isPendingStatus(f.status)).length,
    uniqueProjects: projects.size,
  };
}

export type DailyFormCount = { date: string; label: string; count: number };

/** One row per calendar day between `fromStr` and `toStr` (inclusive). */
export function dailyFormsInRange(
  forms: MaterialIssueForm[],
  fromStr: string,
  toStr: string
): DailyFormCount[] {
  const start = parseISO(fromStr);
  const end = parseISO(toStr);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return [];
  const days = eachDayOfInterval({
    start: startOfDay(start),
    end: startOfDay(end),
  });
  const counts = new Map<string, number>();
  for (const form of forms) {
    const key = formEffectiveDate(form);
    if (!key) continue;
    const day = key.slice(0, 10);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  return days.map((day) => {
    const date = format(day, "yyyy-MM-dd");
    return {
      date,
      label: format(day, "MMM d"),
      count: counts.get(date) ?? 0,
    };
  });
}

/** Category: first segment of item code, else unit, else "Other". */
export function itemCategory(item: FormItem): string {
  const code = item.itemCode?.trim();
  if (code) {
    const seg = code.split(/[-_/]/)[0]?.trim();
    if (seg) return seg.toUpperCase().slice(0, 24);
  }
  const u = item.unit?.trim();
  if (u) return u.slice(0, 24);
  return "Other";
}

export type ReceiverRow = { label: string; count: number };

export function topReceivers(
  forms: MaterialIssueForm[],
  limit = 10
): ReceiverRow[] {
  const map = new Map<string, number>();
  for (const f of forms) {
    const name = (f.receiverName ?? "").trim() || "—";
    const co = (f.receiverCompany ?? "").trim();
    const key = co ? `${name} · ${co}` : name;
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export type IssuedItemRow = {
  itemCode: string;
  itemDescription: string;
  qty: number;
};

export function mostIssuedItems(
  forms: MaterialIssueForm[],
  limit = 12
): IssuedItemRow[] {
  const map = new Map<
    string,
    { itemCode: string; itemDescription: string; qty: number }
  >();
  for (const f of forms) {
    for (const it of f.items ?? []) {
      const code = (it.itemCode ?? "").trim() || "—";
      const desc = (it.itemDescription ?? "").trim() || "—";
      const key = `${code}\t${desc}`;
      const prev = map.get(key);
      const q = Number(it.qty) || 0;
      if (prev) prev.qty += q;
      else map.set(key, { itemCode: code, itemDescription: desc, qty: q });
    }
  }
  return Array.from(map.values())
    .sort((a, b) => b.qty - a.qty)
    .slice(0, limit);
}

export type CategoryQtyRow = { category: string; qty: number };

export function itemsByCategory(forms: MaterialIssueForm[]): CategoryQtyRow[] {
  const map = new Map<string, number>();
  for (const f of forms) {
    for (const it of f.items ?? []) {
      const cat = itemCategory(it);
      const q = Number(it.qty) || 0;
      map.set(cat, (map.get(cat) ?? 0) + q);
    }
  }
  return Array.from(map.entries())
    .map(([category, qty]) => ({ category, qty }))
    .sort((a, b) => b.qty - a.qty);
}
