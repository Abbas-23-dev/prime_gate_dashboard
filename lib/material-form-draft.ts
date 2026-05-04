import type { MaterialIssueFormValues } from "@/lib/validations";

const DRAFT_VERSION = 1 as const;

type DraftEnvelope = {
  v: typeof DRAFT_VERSION;
  savedAt: string;
  values: Partial<MaterialIssueFormValues>;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Shallow-safe merge of draft onto base (items replaced entirely when draft has items). */
export function mergeMaterialDraft(
  base: MaterialIssueFormValues,
  draft: Partial<MaterialIssueFormValues>
): MaterialIssueFormValues {
  const next: MaterialIssueFormValues = { ...base, ...draft };
  if (draft.items && Array.isArray(draft.items) && draft.items.length > 0) {
    next.items = draft.items.map((row, i) => ({
      sn: typeof row.sn === "number" ? row.sn : i + 1,
      itemCode: String(row.itemCode ?? ""),
      itemDescription: String(row.itemDescription ?? ""),
      qty: row.qty ?? "",
      unit: String(row.unit ?? ""),
      remarks: String(row.remarks ?? ""),
    }));
  }
  return next;
}

export function loadMaterialDraft(
  key: string
): Partial<MaterialIssueFormValues> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    if (parsed.v !== DRAFT_VERSION) return null;
    const env = parsed as DraftEnvelope;
    if (!isRecord(env.values)) return null;
    return env.values as Partial<MaterialIssueFormValues>;
  } catch {
    return null;
  }
}

export function saveMaterialDraft(
  key: string,
  values: MaterialIssueFormValues
): void {
  if (typeof window === "undefined") return;
  try {
    const envelope: DraftEnvelope = {
      v: DRAFT_VERSION,
      savedAt: new Date().toISOString(),
      values,
    };
    window.localStorage.setItem(key, JSON.stringify(envelope));
  } catch {
    /* quota / private mode */
  }
}

export function clearMaterialDraft(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

export function materialDraftStorageKey(
  mode: "create" | "edit",
  formId: string
): string {
  return `prime-gate:mi-draft:${mode}:${formId}`;
}
