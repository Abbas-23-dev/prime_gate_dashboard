"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { limit, orderBy } from "firebase/firestore";
import { FiRefreshCw } from "react-icons/fi";
import { TableSkeleton } from "@/components/ui/skeleton";
import { getDocuments } from "@/lib/firebase";
import { MATERIAL_FORMS_COLLECTION } from "@/lib/dashboard-form-utils";
import type { MaterialIssueForm } from "@/types";

export default function ViewFormsPage() {
  const [forms, setForms] = useState<MaterialIssueForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadForms = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await getDocuments<MaterialIssueForm>(
        MATERIAL_FORMS_COLLECTION,
        orderBy("createdAt", "desc"),
        limit(100)
      );
      setForms(rows);
    } catch {
      setForms([]);
      setError("Could not load forms. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadForms();
  }, [loadForms]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="page-title">View forms</h1>
        <p className="page-subtitle">
          Open a form to print an A4 copy. New forms are saved under this list.
        </p>
      </div>

      {error ? (
        <div className="flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200 sm:flex-row sm:items-center sm:justify-between">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void loadForms()}
            className="touch-btn inline-flex shrink-0 gap-2 self-start border border-red-300 bg-white px-3 text-xs font-semibold text-red-900 hover:bg-red-100 sm:self-auto sm:text-sm dark:border-red-800 dark:bg-red-900 dark:text-red-100 dark:hover:bg-red-800"
          >
            <FiRefreshCw className="h-4 w-4" aria-hidden />
            Retry
          </button>
        </div>
      ) : null}

      {loading ? (
        <TableSkeleton rows={6} cols={4} />
      ) : error ? null : forms.length === 0 ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          No forms yet. Create one from the sidebar.
        </p>
      ) : (
        <div className="table-scroll rounded-xl border border-zinc-200 dark:border-zinc-800">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/80">
              <tr>
                <th className="px-4 py-3 font-medium text-zinc-700 dark:text-zinc-300">
                  Project
                </th>
                <th className="px-4 py-3 font-medium text-zinc-700 dark:text-zinc-300">
                  Date
                </th>
                <th className="px-4 py-3 font-medium text-zinc-700 dark:text-zinc-300">
                  Status
                </th>
                <th className="px-4 py-3 font-medium text-zinc-700 dark:text-zinc-300">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {forms.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-zinc-100 last:border-0 dark:border-zinc-800"
                >
                  <td className="px-4 py-3 text-zinc-900 dark:text-zinc-100">
                    {row.project || "—"}
                  </td>
                  <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                    {row.date || "—"}
                  </td>
                  <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                    {row.status ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/dashboard/view-forms/${row.id}`}
                      className="inline-flex min-h-11 items-center font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      View / print
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
