"use client";

import Link from "next/link";
import { notFound, useParams, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";
import {
  FiArrowLeft,
  FiDownload,
  FiEdit2,
  FiPrinter,
  FiRefreshCw,
} from "react-icons/fi";
import { PrintableView } from "@/components/forms/PrintableView";
import { FormPageSkeleton } from "@/components/ui/skeleton";
import { getDocument } from "@/lib/firebase";
import { MATERIAL_FORMS_COLLECTION } from "@/lib/dashboard-form-utils";
import { usePrintHotkey } from "@/hooks/use-print-hotkey";
import { toastInfo } from "@/lib/toast";
import type { MaterialIssueForm } from "@/types";

const PRINT_PAGE_STYLE = `
  @page { size: A4; margin: 10mm; }
  @media print {
    html, body {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
  }
`;

function formatMeta(iso?: string) {
  if (!iso?.trim()) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    dateStyle: "full",
    timeStyle: "short",
  });
}

export default function ViewFormDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const id = typeof params.id === "string" ? params.id : "";
  const [form, setForm] = useState<MaterialIssueForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);
  const autoPrintDone = useRef(false);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: () => `material-issue-${id.slice(0, 12)}`,
    pageStyle: PRINT_PAGE_STYLE,
  });

  const triggerPrint = useCallback(() => {
    handlePrint();
  }, [handlePrint]);

  usePrintHotkey(triggerPrint, Boolean(form && !loading));
  const shouldAutoPrint = searchParams.get("autoprint") === "1";

  const loadForm = useCallback(async () => {
    if (!id) {
      setLoading(false);
      setLoadError("Missing form id.");
      setMissing(false);
      setForm(null);
      return;
    }
    setLoading(true);
    setLoadError(null);
    setMissing(false);
    try {
      const doc = await getDocument<MaterialIssueForm>(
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
      setLoadError("Could not load this form. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadForm();
  }, [loadForm]);

  useEffect(() => {
    if (!shouldAutoPrint || loading || !form || autoPrintDone.current) return;
    autoPrintDone.current = true;
    const timer = window.setTimeout(() => {
      triggerPrint();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [shouldAutoPrint, loading, form, triggerPrint]);

  if (missing) {
    notFound();
  }

  if (loading) {
    return <FormPageSkeleton />;
  }

  if (loadError || !form) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <Link
          href="/dashboard/view-forms"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-indigo-600 hover:underline md:text-base dark:text-indigo-400"
        >
          <FiArrowLeft className="h-4 w-4" aria-hidden />
          Back to list
        </Link>
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          <p role="alert">{loadError ?? "Unable to load this form."}</p>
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
      <div className="no-print flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <Link
          href="/dashboard/view-forms"
          className="touch-btn w-full border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-800 hover:bg-zinc-50 sm:w-auto dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
        >
          <FiArrowLeft className="h-4 w-4" aria-hidden />
          Back to list
        </Link>
        <div className="flex w-full flex-wrap gap-2 sm:ml-auto sm:w-auto sm:justify-end">
          <button
            type="button"
            onClick={triggerPrint}
            className="touch-btn flex-1 bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-zinc-800 sm:flex-initial dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <FiPrinter className="h-4 w-4" aria-hidden />
            Print
          </button>
          <button
            type="button"
            onClick={() => {
              window.open(
                `/dashboard/view-forms/${form.id}?autoprint=1`,
                "_blank",
                "noopener,noreferrer"
              );
              toastInfo("PDF print dialog opened.");
            }}
            className="touch-btn flex-1 border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 sm:flex-initial dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            <FiDownload className="h-4 w-4" aria-hidden />
            Download PDF
          </button>
          <Link
            href={`/dashboard/view-forms/${form.id}/edit`}
            className="touch-btn flex-1 border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 sm:flex-initial dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            <FiEdit2 className="h-4 w-4" aria-hidden />
            Edit
          </Link>
        </div>
      </div>

      <section
        className="no-print rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-900/50"
        aria-label="Form metadata"
      >
        <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Metadata
        </h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3">
          <div>
            <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Form ID
            </dt>
            <dd className="mt-0.5 break-all font-mono text-sm text-zinc-900 dark:text-zinc-100">
              {form.id}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Status
            </dt>
            <dd className="mt-0.5 text-sm text-zinc-900 dark:text-zinc-100">
              {form.status?.trim() || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Created at
            </dt>
            <dd className="mt-0.5 text-sm text-zinc-900 dark:text-zinc-100">
              {formatMeta(form.createdAt)}
            </dd>
            <dd className="mt-1 break-all font-mono text-[10px] text-zinc-500 dark:text-zinc-500">
              {form.createdAt || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Updated at
            </dt>
            <dd className="mt-0.5 text-sm text-zinc-900 dark:text-zinc-100">
              {formatMeta(form.updatedAt)}
            </dd>
            <dd className="mt-1 break-all font-mono text-[10px] text-zinc-500 dark:text-zinc-500">
              {form.updatedAt?.trim() || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Updated by
            </dt>
            <dd className="mt-0.5 text-sm text-zinc-900 dark:text-zinc-100">
              {form.updatedBy?.trim() || "—"}
            </dd>
            {form.updatedByEmail?.trim() ? (
              <dd className="mt-1 break-all text-xs text-zinc-600 dark:text-zinc-400">
                {form.updatedByEmail.trim()}
              </dd>
            ) : null}
          </div>
        </dl>
      </section>

      <div className="rounded-lg border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-950 md:p-4">
        <PrintableView ref={printRef} form={form} />
      </div>

      <p className="no-print text-center text-xs text-zinc-500 dark:text-zinc-400">
        The area above matches the saved form. Use <strong>Print</strong> for
        A4 output; raw ISO timestamps are shown under metadata for auditing.
      </p>
    </div>
  );
}
