"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FiArrowLeft, FiRefreshCw } from "react-icons/fi";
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

export default function EditFormPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === "string" ? params.id : "";
  const [form, setForm] = useState<MaterialIssueFormModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [saving, setSaving] = useState(false);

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

  const defaults = useMemo(
    () => (form ? materialFormToEditDefaults(form) : undefined),
    [form]
  );

  async function handleSave(data: MaterialIssueFormModel) {
    setSaving(true);
    const tid = toast.loading("Saving form…");
    try {
      const now = new Date().toISOString();
      await setDocument(MATERIAL_FORMS_COLLECTION, data.id, {
        ...data,
        updatedAt: now,
      });
      toast.success("Form saved. Returning to list…", { id: tid });
      await new Promise((r) => setTimeout(r, 400));
      router.push("/dashboard/view-forms");
    } catch {
      toast.error("Save failed. Check your connection and try again.", {
        id: tid,
      });
    } finally {
      setSaving(false);
    }
  }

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
          <p role="alert">{error}</p>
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
          href="/dashboard/view-forms"
          className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-indigo-600 hover:underline md:text-base dark:text-indigo-400"
        >
          <FiArrowLeft className="h-4 w-4" aria-hidden />
          View forms
        </Link>
        <h1 className="page-title">Edit form</h1>
        <p className="mt-1 font-mono text-xs text-zinc-500 dark:text-zinc-400">
          {form.id}
        </p>
      </div>
      <MaterialIssueForm
        key={form.id}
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
    </div>
  );
}
