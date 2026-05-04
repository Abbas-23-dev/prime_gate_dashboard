"use client";

import Link from "next/link";
import { limit, orderBy } from "firebase/firestore";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast, toastInfo, toastWarning } from "@/lib/toast";
import {
  FiChevronLeft,
  FiChevronRight,
  FiDownload,
  FiEdit2,
  FiEye,
  FiPrinter,
  FiRefreshCw,
  FiSearch,
  FiTrash2,
} from "react-icons/fi";
import { deleteDocument, getDocuments } from "@/lib/firebase";
import {
  MATERIAL_FORMS_COLLECTION,
  totalItemsInForm,
} from "@/lib/dashboard-form-utils";
import { exportFormsToExcel } from "@/lib/excelExport";
import type { MaterialIssueForm } from "@/types";
import { Spinner } from "@/components/ui/spinner";
import { TableSkeleton } from "@/components/ui/skeleton";

const PAGE_SIZE = 10;

function formEffectiveDate(form: MaterialIssueForm): string {
  const d = form.date?.trim();
  if (d) return d.slice(0, 10);
  if (form.createdAt) return form.createdAt.slice(0, 10);
  return "";
}

function dateInRange(d: string, from: string, to: string): boolean {
  if (!from && !to) return true;
  if (!d) return false;
  if (from && d < from) return false;
  if (to && d > to) return false;
  return true;
}

type DeleteConfirmRequest =
  | { type: "single"; id: string; label: string }
  | { type: "bulk"; ids: string[] };

type ConfirmDelete = null | DeleteConfirmRequest;

export default function ViewFormsPage() {
  const [forms, setForms] = useState<MaterialIssueForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<ConfirmDelete>(null);
  const [deleting, setDeleting] = useState(false);

  const loadForms = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const rows = await getDocuments<MaterialIssueForm>(
        MATERIAL_FORMS_COLLECTION,
        orderBy("createdAt", "desc"),
        limit(500)
      );
      setForms(rows);
    } catch {
      setForms([]);
      setLoadError("Could not load forms from Firestore.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadForms();
  }, [loadForms]);

  useEffect(() => {
    setPage(1);
  }, [search, dateFrom, dateTo, projectFilter, statusFilter]);

  const projects = useMemo(() => {
    const set = new Set<string>();
    for (const f of forms) {
      const p = f.project?.trim();
      if (p) set.add(p);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [forms]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return forms.filter((f) => {
      if (q) {
        const idMatch = f.id.toLowerCase().includes(q);
        const recv = (f.receiverName ?? "").toLowerCase().includes(q);
        const proj = (f.project ?? "").toLowerCase().includes(q);
        if (!idMatch && !recv && !proj) return false;
      }
      const eff = formEffectiveDate(f);
      if (!dateInRange(eff, dateFrom, dateTo)) return false;
      if (projectFilter && f.project !== projectFilter) return false;
      if (statusFilter) {
        const s = (f.status ?? "").trim().toLowerCase();
        if (s !== statusFilter.toLowerCase()) return false;
      }
      return true;
    });
  }, [forms, search, dateFrom, dateTo, projectFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  useEffect(() => {
    setPage((p) => Math.min(p, totalPages));
  }, [totalPages]);

  const pageSlice = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const idsOnPage = pageSlice.map((f) => f.id);
  const allOnPageSelected =
    idsOnPage.length > 0 && idsOnPage.every((id) => selectedSet.has(id));

  function toggleId(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleSelectAllOnPage() {
    if (allOnPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !idsOnPage.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...idsOnPage])));
    }
  }

  const openDeleteConfirm = useCallback((next: DeleteConfirmRequest) => {
    toastWarning(
      next.type === "bulk"
        ? `You are about to delete ${next.ids.length} form(s). Confirm in the dialog.`
        : "Permanent delete — confirm in the dialog."
    );
    setConfirmDelete(next);
  }, []);

  async function executeDelete() {
    if (!confirmDelete) return;
    setDeleting(true);
    const tid = toast.loading(
      confirmDelete.type === "bulk"
        ? `Deleting ${confirmDelete.ids.length} form(s)…`
        : "Deleting form…"
    );
    try {
      if (confirmDelete.type === "single") {
        await deleteDocument(
          MATERIAL_FORMS_COLLECTION,
          confirmDelete.id
        );
      } else {
        await Promise.all(
          confirmDelete.ids.map((id) =>
            deleteDocument(MATERIAL_FORMS_COLLECTION, id)
          )
        );
      }
      setSelectedIds((prev) =>
        confirmDelete.type === "single"
          ? prev.filter((x) => x !== confirmDelete.id)
          : prev.filter((x) => !confirmDelete.ids.includes(x))
      );
      setConfirmDelete(null);
      await loadForms();
      toast.success(
        confirmDelete.type === "bulk"
          ? "Selected forms were deleted."
          : "Form deleted.",
        { id: tid }
      );
    } catch {
      toast.error("Could not delete. Check your connection and Firestore rules.", {
        id: tid,
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">View forms</h1>
          <p className="page-subtitle">
            Search, filter, export, and manage material issue forms.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            exportFormsToExcel(filtered);
            toastInfo("Excel export started for filtered forms.");
          }}
          disabled={filtered.length === 0}
          className="touch-btn w-full border border-zinc-300 bg-white text-zinc-800 shadow-sm hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
        >
          <FiDownload className="h-4 w-4" aria-hidden />
          Export all to Excel
        </button>
      </div>

      <div className="no-print space-y-4 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="relative">
          <FiSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            placeholder="Search by form ID, receiver name, or project…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="form-control bg-zinc-50 pl-10 pr-3 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Date from
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="form-control px-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Date to
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="form-control px-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Project
            </label>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="form-control px-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
            >
              <option value="">All projects</option>
              {projects.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="form-control px-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="draft">Draft</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>
      </div>

      {selectedIds.length > 0 ? (
        <div className="no-print flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm dark:border-amber-900 dark:bg-amber-950/40">
          <span className="font-medium text-amber-900 dark:text-amber-100">
            {selectedIds.length} selected
          </span>
          <button
            type="button"
            onClick={() =>
              openDeleteConfirm({ type: "bulk", ids: [...selectedIds] })
            }
            className="touch-btn bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700 sm:text-sm"
          >
            Delete selected
          </button>
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            className="inline-flex min-h-11 items-center text-xs font-medium text-amber-900 underline-offset-2 hover:underline sm:text-sm dark:text-amber-200"
          >
            Clear selection
          </button>
        </div>
      ) : null}

      {loadError ? (
        <div className="flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-red-800 dark:text-red-200">{loadError}</p>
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
        <TableSkeleton rows={8} cols={7} />
      ) : loadError ? null : filtered.length === 0 ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          No forms match your filters.
        </p>
      ) : (
        <>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Showing {(page - 1) * PAGE_SIZE + 1}–
            {Math.min(page * PAGE_SIZE, filtered.length)} of{" "}
            {filtered.length}
          </p>

          <div className="no-print table-scroll rounded-xl border border-zinc-200 dark:border-zinc-800">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/80">
                <tr>
                  <th className="w-10 px-3 py-3">
                    <input
                      type="checkbox"
                      checked={allOnPageSelected}
                      onChange={toggleSelectAllOnPage}
                      aria-label="Select all on this page"
                      className="rounded border-zinc-400"
                    />
                  </th>
                  <th className="px-3 py-3 font-medium text-zinc-700 dark:text-zinc-300">
                    Form ID
                  </th>
                  <th className="px-3 py-3 font-medium text-zinc-700 dark:text-zinc-300">
                    Date
                  </th>
                  <th className="px-3 py-3 font-medium text-zinc-700 dark:text-zinc-300">
                    Receiver
                  </th>
                  <th className="px-3 py-3 font-medium text-zinc-700 dark:text-zinc-300">
                    Project
                  </th>
                  <th className="px-3 py-3 font-medium text-zinc-700 dark:text-zinc-300">
                    Items
                  </th>
                  <th className="px-3 py-3 font-medium text-zinc-700 dark:text-zinc-300">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {pageSlice.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-zinc-100 last:border-0 dark:border-zinc-800"
                  >
                    <td className="px-3 py-3">
                      <input
                        type="checkbox"
                        checked={selectedSet.has(row.id)}
                        onChange={() => toggleId(row.id)}
                        aria-label={`Select form ${row.id}`}
                        className="rounded border-zinc-400"
                      />
                    </td>
                    <td className="max-w-[140px] truncate px-3 py-3 font-mono text-xs text-zinc-900 dark:text-zinc-100" title={row.id}>
                      {row.id}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-zinc-800 dark:text-zinc-200">
                      {row.date || "—"}
                    </td>
                    <td className="max-w-[120px] truncate px-3 py-3 text-zinc-800 dark:text-zinc-200" title={row.receiverName}>
                      {row.receiverName || "—"}
                    </td>
                    <td className="max-w-[140px] truncate px-3 py-3 text-zinc-800 dark:text-zinc-200" title={row.project}>
                      {row.project || "—"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 tabular-nums text-zinc-800 dark:text-zinc-200">
                      {totalItemsInForm(row)}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1">
                        <Link
                          href={`/dashboard/view-forms/${row.id}`}
                          className="touch-icon text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                          title="View"
                        >
                          <FiEye className="h-4 w-4" />
                        </Link>
                        <Link
                          href={`/dashboard/view-forms/${row.id}/edit`}
                          className="touch-icon text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                          title="Edit"
                        >
                          <FiEdit2 className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          title="Delete"
                          onClick={() =>
                            openDeleteConfirm({
                              type: "single",
                              id: row.id,
                              label: row.project || row.id,
                            })
                          }
                          className="touch-icon text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                        >
                          <FiTrash2 className="h-4 w-4" />
                        </button>
                        <Link
                          href={`/dashboard/view-forms/${row.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="touch-icon text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                          title="Print"
                        >
                          <FiPrinter className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          title="Download PDF"
                          onClick={() => {
                            window.open(
                              `/dashboard/view-forms/${row.id}?autoprint=1`,
                              "_blank",
                              "noopener,noreferrer"
                            );
                            toastInfo("PDF print dialog opened.");
                          }}
                          className="touch-icon text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                        >
                          <FiDownload className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="touch-btn border border-zinc-300 px-3 text-sm font-medium disabled:opacity-40 dark:border-zinc-600"
            >
              <FiChevronLeft className="h-4 w-4" />
              Previous
            </button>
            <span className="text-sm text-zinc-600 dark:text-zinc-400 md:text-base">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="touch-btn border border-zinc-300 px-3 text-sm font-medium disabled:opacity-40 dark:border-zinc-600"
            >
              Next
              <FiChevronRight className="h-4 w-4" />
            </button>
          </div>
        </>
      )}

      {confirmDelete ? (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
        >
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
            <h2
              id="delete-dialog-title"
              className="text-lg font-semibold text-zinc-900 dark:text-zinc-50"
            >
              {confirmDelete.type === "bulk"
                ? "Delete selected forms?"
                : "Delete this form?"}
            </h2>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              {confirmDelete.type === "bulk"
                ? `This will permanently delete ${confirmDelete.ids.length} form(s). This cannot be undone.`
                : `This will permanently delete the form “${confirmDelete.label}”. This cannot be undone.`}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(null)}
                className="touch-btn border border-zinc-300 px-4 text-sm font-medium dark:border-zinc-600"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void executeDelete()}
                className="touch-btn bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? (
                  <>
                    <Spinner size="sm" className="text-white" />
                    Deleting…
                  </>
                ) : (
                  "Delete"
                )}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
