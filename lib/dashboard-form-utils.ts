import {
  eachDayOfInterval,
  format,
  isThisMonth,
  isToday,
  parseISO,
  startOfDay,
  subDays,
} from "date-fns";
import type { MaterialIssueForm } from "@/types";

export type FormRow = MaterialIssueForm;

/** Firestore collection for material issue forms (dashboard + create flow). */
export const MATERIAL_FORMS_COLLECTION = "material-issue-forms";

export function parseFormDate(createdAt: string): Date | null {
  try {
    const d = parseISO(createdAt);
    return Number.isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
}

export function totalItemsInForm(form: MaterialIssueForm): number {
  if (!form.items?.length) return 0;
  return form.items.reduce((sum, i) => sum + (Number(i.qty) || 0), 0);
}

export function isPendingStatus(status: string | undefined): boolean {
  const s = (status ?? "").trim().toLowerCase();
  return s === "pending" || s === "draft";
}

export function computeDashboardStats(forms: FormRow[]) {
  const today = forms.filter((f) => {
    const d = parseFormDate(f.createdAt);
    return d && isToday(d);
  }).length;

  const thisMonth = forms.filter((f) => {
    const d = parseFormDate(f.createdAt);
    return d && isThisMonth(d);
  }).length;

  const itemsThisMonth = forms
    .filter((f) => {
      const d = parseFormDate(f.createdAt);
      return d && isThisMonth(d);
    })
    .reduce((sum, f) => sum + totalItemsInForm(f), 0);

  const pending = forms.filter((f) => isPendingStatus(f.status)).length;

  return { today, thisMonth, itemsThisMonth, pending };
}

export function buildDailyFormCounts(forms: FormRow[], lastDays: number) {
  const end = startOfDay(new Date());
  const start = startOfDay(subDays(end, lastDays - 1));
  const days = eachDayOfInterval({ start, end });
  const map = new Map<string, number>();
  for (const day of days) {
    map.set(format(day, "yyyy-MM-dd"), 0);
  }
  for (const f of forms) {
    const d = parseFormDate(f.createdAt);
    if (!d) continue;
    const k = format(startOfDay(d), "yyyy-MM-dd");
    if (map.has(k)) map.set(k, (map.get(k) ?? 0) + 1);
  }
  return days.map((day) => {
    const date = format(day, "yyyy-MM-dd");
    return {
      date,
      label: format(day, "MMM d"),
      count: map.get(date) ?? 0,
    };
  });
}
