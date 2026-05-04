"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";
import { FiArrowLeft, FiPrinter } from "react-icons/fi";
import { PrintableView } from "@/components/forms/PrintableView";
import { getDocument } from "@/lib/firebase";
import { MATERIAL_FORMS_COLLECTION } from "@/lib/dashboard-form-utils";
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

export default function ViewFormPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const [form, setForm] = useState<MaterialIssueForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: () => `material-issue-${id.slice(0, 12)}`,
    pageStyle: PRINT_PAGE_STYLE,
  });

  const triggerPrint = useCallback(() => {
    handlePrint();
  }, [handlePrint]);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      setError("Missing form id.");
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const doc = await getDocument<MaterialIssueForm>(
          MATERIAL_FORMS_COLLECTION,
          id
        );
        if (cancelled) return;
        if (!doc) {
          setForm(null);
          setError("Form not found.");
        } else {
          setForm(doc);
        }
      } catch {
        if (!cancelled) {
          setForm(null);
          setError("Could not load this form.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div
          className="h-9 w-9 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700 dark:border-zinc-600 dark:border-t-zinc-200"
          role="status"
          aria-label="Loading"
        />
      </div>
    );
  }

  if (error || !form) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <Link
          href="/dashboard/view-forms"
          className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
        >
          <FiArrowLeft className="h-4 w-4" aria-hidden />
          Back to forms
        </Link>
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {error ?? "Form not found."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/view-forms"
          className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
        >
          <FiArrowLeft className="h-4 w-4" aria-hidden />
          All forms
        </Link>
        <button
          type="button"
          onClick={triggerPrint}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <FiPrinter className="h-4 w-4" aria-hidden />
          Print form
        </button>
      </div>

      <PrintableView ref={printRef} form={form} />

      <p className="no-print text-center text-xs text-zinc-500 dark:text-zinc-400">
        Use <strong>Print form</strong> for a clean A4 layout. For browser print
        (Ctrl+P), the sidebar and header are hidden automatically.
      </p>
    </div>
  );
}
