"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FiArrowLeft, FiCheckCircle, FiRefreshCw } from "react-icons/fi";
import { useAuth } from "@/components/auth-provider";
import { FormPageSkeleton } from "@/components/ui/skeleton";

const MaterialIssueForm = dynamic(
  () =>
    import("@/components/forms/MaterialIssueForm").then((m) => ({
      default: m.MaterialIssueForm,
    })),
  { loading: () => <FormPageSkeleton />, ssr: false }
);
import type { MaterialIssueFormValues } from "@/lib/validations";
import { getDocument, setDocument } from "@/lib/firebase";
import { MATERIAL_FORMS_COLLECTION } from "@/lib/dashboard-form-utils";
import { materialDraftStorageKey } from "@/lib/material-form-draft";
import { materialFormToEditDefaults } from "@/lib/material-form-edit-defaults";
import { toast } from "@/lib/toast";
import type { MaterialIssueForm as MaterialIssueFormModel } from "@/types";

function formatMeta(iso?: string) {
  if (!iso?.trim()) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function editorLabel(user: { name: string; email: string } | null): string {
  if (!user) return "";
  const name = user.name?.trim();
  if (name) return name;
  return user.email?.trim() || "Signed-in user";
}

export default function ViewFormEditPage() {
  const params = useParams();
  const { user, loading: authLoading } = useAuth();
  const id = typeof params.id === "string" ? params.id : "";

  const [form, setForm] = useState<MaterialIssueFormModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const loadForm = useCallback(async () => {
    if (!id) {
      setLoading(false);
      setError("Missing form id.");
      setMissing(false);
      setForm(null);
      return;
    }
    setLoading(true);
    setError(null);
    setMissing(false);
    try {
      const doc = await getDocument<MaterialIssueFormModel>(
        MATERIAL_FORMS_COLLECTION,
        id
      );
      if (!doc) {
        setForm(null);
        setMissing(true);
      } else {
        setForm(doc);
      }
    } catch {
      setForm(null);
      setError("Could not load this form. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadForm();
  }, [loadForm]);

  const defaults = useMemo<Partial<MaterialIssueFormValues> | undefined>(
    () => (form ? materialFormToEditDefaults(form) : undefined),
    [form]
  );

  const handleSave = useCallback(
    async (data: MaterialIssueFormModel) => {
      setSaveError(null);
      setSaveSuccess(false);
      setSaving(true);
      const tid = toast.loading("Saving changes…");
      const now = new Date().toISOString();
      const byName = editorLabel(user);
      const byEmail = user?.email?.trim() ?? "";
      try {
        await setDocument(MATERIAL_FORMS_COLLECTION, data.id, {
          ...data,
          updatedAt: now,
          updatedBy: byName || "Unknown",
          ...(byEmail ? { updatedByEmail: byEmail } : {}),
        });
        setForm((prev) =>
          prev
            ? {
                ...data,
                updatedAt: now,
                updatedBy: byName || "Unknown",
                ...(byEmail ? { updatedByEmail: byEmail } : {}),
              }
            : prev
        );
        setSaveSuccess(true);
        toast.success("Form saved.", { id: tid });
      } catch {
        const msg = "Save failed. Check your connection and try again.";
        setSaveError(msg);
        toast.error(msg, { id: tid });
      } finally {
        setSaving(false);
      }
    },
    [user]
  );

  if (missing) {
    notFound();
  }

  if (loading) {
    return <FormPageSkeleton />;
  }

  if (error || !form || !defaults) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <Link
          href="/dashboard/view-forms"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-indigo-600 hover:underline md:text-base dark:text-indigo-400"
        >
          <FiArrowLeft className="h-4 w-4" aria-hidden />
          Back to forms
        </Link>
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          <p className="text-red-800 dark:text-red-200" role="alert">
            {error}
          </p>
          {id ? (
            <button
              type="button"
              onClick={() => void loadForm()}
              className="touch-btn mt-3 inline-flex gap-2 border border-red-300 bg-white px-3 text-xs font-semibold text-red-900 hover:bg-red-100 dark:border-red-800 dark:bg-red-900 dark:text-red-100 dark:hover:bg-red-800"
            >
              <FiRefreshCw className="h-4 w-4" aria-hidden />
              Retry
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/dashboard/view-forms/${form.id}`}
          className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-indigo-600 hover:underline md:text-base dark:text-indigo-400"
        >
          <FiArrowLeft className="h-4 w-4" aria-hidden />
          View form
        </Link>
        <h1 className="page-title">Edit form</h1>
        <p className="mt-1 font-mono text-xs text-zinc-500 dark:text-zinc-400">
          {form.id}
        </p>
      </div>

      <section
        className="rounded-xl border border-zinc-200 bg-zinc-50/90 p-4 dark:border-zinc-800 dark:bg-zinc-900/50"
        aria-label="Last update"
      >
        <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Updated by (last save)
        </h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2 md:gap-4">
          <div>
            <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Name
            </dt>
            <dd className="mt-0.5 text-sm text-zinc-900 dark:text-zinc-100">
              {form.updatedBy?.trim() || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Email
            </dt>
            <dd className="mt-0.5 break-all text-sm text-zinc-900 dark:text-zinc-100">
              {form.updatedByEmail?.trim() || "—"}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Updated at
            </dt>
            <dd className="mt-0.5 text-sm text-zinc-900 dark:text-zinc-100">
              {formatMeta(form.updatedAt)}
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-zinc-600 dark:text-zinc-400">
          Your edits will be validated before save. Saving will record you as{" "}
          <strong className="font-medium text-zinc-800 dark:text-zinc-200">
            {authLoading ? "…" : editorLabel(user) || "Signed-in user"}
          </strong>
          {!authLoading && user?.email ? (
            <>
              {" "}
              (<span className="break-all">{user.email}</span>)
            </>
          ) : null}
          .
        </p>
      </section>

      {saveSuccess ? (
        <div
          className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100 sm:flex-row sm:items-center sm:justify-between"
          role="status"
        >
          <div className="flex items-start gap-3">
            <FiCheckCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden
            />
            <div>
              <p className="text-sm font-semibold">Form saved</p>
              <p className="mt-0.5 text-xs text-emerald-800/90 dark:text-emerald-200/90">
                Changes are stored. You can keep editing or open the read-only
                view.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="touch-btn border border-emerald-300 bg-white px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-900 dark:text-emerald-100 dark:hover:bg-emerald-900/80"
              onClick={() => setSaveSuccess(false)}
            >
              Dismiss
            </button>
            <Link
              href={`/dashboard/view-forms/${form.id}`}
              className="touch-btn bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              View form
            </Link>
          </div>
        </div>
      ) : null}

      {saveError ? (
        <p
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
          role="alert"
        >
          {saveError}
        </p>
      ) : null}

      <MaterialIssueForm
        key={`${form.id}-${form.updatedAt ?? form.createdAt}`}
        formId={form.id}
        defaultValues={defaults}
        draftStorageKey={materialDraftStorageKey("edit", form.id)}
        preserveMetadata={{
          createdAt: form.createdAt,
          status: form.status,
        }}
        onSave={handleSave}
        isSaving={saving}
      />

      <p className="text-center text-xs text-zinc-500 dark:text-zinc-400">
        Invalid fields block save: fix highlighted errors, then use{" "}
        <strong>Save form</strong>.
      </p>
    </div>
  );
}
