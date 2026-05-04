"use client";

import { format, subDays } from "date-fns";
import { limit, orderBy } from "firebase/firestore";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";
import {
  FiDownload,
  FiFileText,
  FiFilter,
  FiPrinter,
  FiRefreshCw,
} from "react-icons/fi";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTheme } from "@/components/theme-provider";
import {
  PanelSkeleton,
  StatCardSkeleton,
  TableSkeleton,
} from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { downloadReportPdf } from "@/lib/export-report-pdf";
import {
  MATERIAL_FORMS_COLLECTION,
  totalItemsInForm,
} from "@/lib/dashboard-form-utils";
import { exportFormsToExcel } from "@/lib/excelExport";
import { getDocuments } from "@/lib/firebase";
import { toast, toastInfo } from "@/lib/toast";
import {
  computeReportSummary,
  dailyFormsInRange,
  filterFormsByDateRange,
  formEffectiveDate,
  itemsByCategory,
  mostIssuedItems,
  topReceivers,
} from "@/lib/report-aggregations";
import type { MaterialIssueForm } from "@/types";
import { usePrintHotkey } from "@/hooks/use-print-hotkey";

const PRINT_PAGE_STYLE = `
  @page { size: A4; margin: 10mm; }
  @media print {
    .no-print { display: none !important; }
    html, body {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
  }
`;

const CHART_COLORS = [
  "#4f46e5",
  "#0d9488",
  "#c026d3",
  "#ea580c",
  "#2563eb",
  "#16a34a",
  "#ca8a04",
  "#dc2626",
];

function StatTile({
  title,
  value,
  hint,
}: {
  title: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-[10px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400 sm:text-xs">
        {title}
      </p>
      {hint ? (
        <p className="mt-0.5 text-[10px] text-zinc-400 dark:text-zinc-500">
          {hint}
        </p>
      ) : null}
      <p className="mt-2 text-xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50 sm:text-2xl lg:text-3xl">
        {value}
      </p>
    </div>
  );
}

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 md:text-base">
        {title}
      </h3>
      {subtitle ? (
        <p className="mt-0.5 text-[10px] text-zinc-500 dark:text-zinc-400">
          {subtitle}
        </p>
      ) : null}
      <div className="mt-3 h-56 w-full min-h-[200px]">{children}</div>
    </div>
  );
}

export default function ReportsPage() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const axis = dark ? "#a1a1aa" : "#71717a";
  const grid = dark ? "#3f3f46" : "#e4e4e7";
  const printRef = useRef<HTMLDivElement>(null);

  const [dateFrom, setDateFrom] = useState(() =>
    format(subDays(new Date(), 30), "yyyy-MM-dd")
  );
  const [dateTo, setDateTo] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [appliedFrom, setAppliedFrom] = useState<string | null>(null);
  const [appliedTo, setAppliedTo] = useState<string | null>(null);
  const [generated, setGenerated] = useState(false);

  const [forms, setForms] = useState<MaterialIssueForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [rangeError, setRangeError] = useState<string | null>(null);

  const loadForms = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const rows = await getDocuments<MaterialIssueForm>(
        MATERIAL_FORMS_COLLECTION,
        orderBy("createdAt", "desc"),
        limit(1000)
      );
      setForms(rows);
    } catch {
      setForms([]);
      setLoadError("Could not load forms.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadForms();
  }, [loadForms]);

  const filtered = useMemo(() => {
    if (!generated || !appliedFrom || !appliedTo) return [];
    return filterFormsByDateRange(forms, appliedFrom, appliedTo);
  }, [forms, generated, appliedFrom, appliedTo]);

  const summary = useMemo(
    () => computeReportSummary(filtered),
    [filtered]
  );

  const dailyData = useMemo(() => {
    if (!generated || !appliedFrom || !appliedTo) return [];
    return dailyFormsInRange(filtered, appliedFrom, appliedTo);
  }, [filtered, generated, appliedFrom, appliedTo]);

  const receiversData = useMemo(() => topReceivers(filtered, 10), [filtered]);
  const itemsData = useMemo(() => mostIssuedItems(filtered, 10), [filtered]);
  const categoryData = useMemo(() => itemsByCategory(filtered).slice(0, 12), [filtered]);

  const categoryChartData = useMemo(
    () =>
      categoryData.map((c, i) => ({
        name:
          c.category.length > 10
            ? `${c.category.slice(0, 8)}…`
            : c.category,
        full: c.category,
        qty: c.qty,
        fill: CHART_COLORS[i % CHART_COLORS.length]!,
      })),
    [categoryData]
  );

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: () =>
      appliedFrom && appliedTo
        ? `reports-${appliedFrom}-${appliedTo}`
        : "reports",
    pageStyle: PRINT_PAGE_STYLE,
  });

  const triggerPrintFromHotkey = useCallback(() => {
    if (!generated || !appliedFrom || !appliedTo) return;
    handlePrint();
    toastInfo("Print dialog opened — use “Save as PDF” if needed.");
  }, [appliedFrom, appliedTo, generated, handlePrint]);

  usePrintHotkey(triggerPrintFromHotkey, generated && Boolean(appliedFrom && appliedTo));

  const onGenerate = () => {
    setRangeError(null);
    if (!dateFrom || !dateTo) {
      setRangeError("Choose both start and end dates.");
      return;
    }
    if (dateFrom > dateTo) {
      setRangeError("Start date must be on or before end date.");
      return;
    }
    setAppliedFrom(dateFrom);
    setAppliedTo(dateTo);
    setGenerated(true);
    toastInfo("Report generated for the selected range.");
  };

  const onExportExcel = () => {
    if (!generated || !appliedFrom || !appliedTo) return;
    exportFormsToExcel(
      filtered,
      `prime-gate-report-${appliedFrom}-to-${appliedTo}.xlsx`
    );
    toastInfo("Excel file download started.");
  };

  const onExportPdf = () => {
    if (!generated || !appliedFrom || !appliedTo) return;
    downloadReportPdf(appliedFrom, appliedTo, filtered, {
      daily: dailyData.map((d) => ({ label: d.label, count: d.count })),
      topReceivers: receiversData,
      mostItems: itemsData,
      byCategory: categoryData,
    });
    toast.success("PDF report saved.");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-12">
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle max-w-xl">
            Filter material issue forms by{" "}
            <strong>form date</strong> (header date, falling back to created
            date), then export or print.
          </p>
        </div>
        <Link
          href="/dashboard/view-forms"
          className="inline-flex min-h-11 items-center text-sm font-medium text-indigo-600 hover:underline md:text-base dark:text-indigo-400"
        >
          View all forms
        </Link>
      </div>

      <section className="no-print rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              From
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="min-h-11 w-full min-w-[11rem] rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base text-zinc-900 shadow-sm outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-400 sm:w-auto md:text-sm dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              To
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="min-h-11 w-full min-w-[11rem] rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base text-zinc-900 shadow-sm outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-400 sm:w-auto md:text-sm dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onGenerate}
            className="touch-btn bg-zinc-900 px-4 text-sm font-semibold text-white shadow-sm hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {loading ? (
              <Spinner size="sm" className="text-white dark:text-zinc-900" />
            ) : (
              <FiFilter className="h-4 w-4" aria-hidden />
            )}
            Generate report
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadForms()}
            className="touch-btn border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            {loading ? (
              <Spinner size="sm" />
            ) : (
              <FiRefreshCw className="h-4 w-4" aria-hidden />
            )}
            Reload data
          </button>
        </div>
        {rangeError ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400" role="alert">
            {rangeError}
          </p>
        ) : null}
        {loadError ? (
          <div className="mt-3 flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200 sm:flex-row sm:items-center sm:justify-between">
            <p role="alert">{loadError}</p>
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
      </section>

      {loading ? (
        <div className="space-y-8" aria-busy>
          <StatCardSkeleton count={4} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:gap-6 xl:gap-8">
            <PanelSkeleton />
            <PanelSkeleton />
            <PanelSkeleton />
            <PanelSkeleton />
          </div>
          <TableSkeleton rows={6} cols={6} />
        </div>
      ) : null}

      {!loading && generated && appliedFrom && appliedTo ? (
        <>
          <div className="no-print flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onExportExcel}
              className="touch-btn border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              <FiDownload className="h-4 w-4" aria-hidden />
              Export Excel
            </button>
            <button
              type="button"
              onClick={onExportPdf}
              className="touch-btn border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              <FiFileText className="h-4 w-4" aria-hidden />
              Export PDF
            </button>
            <button
              type="button"
              onClick={() => {
                handlePrint();
                toastInfo("Print dialog opened — use “Save as PDF” if needed.");
              }}
              className="touch-btn bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              <FiPrinter className="h-4 w-4" aria-hidden />
              Print report
            </button>
          </div>

          <div ref={printRef} className="space-y-8 print:space-y-6">
            <header className="border-b border-zinc-200 pb-4 dark:border-zinc-800">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 md:text-xl lg:text-2xl">
                Material issue report
              </h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 md:text-base">
                Period{" "}
                <span className="font-mono tabular-nums">
                  {appliedFrom} — {appliedTo}
                </span>
                {" · "}
                {format(new Date(), "PPpp")}
              </p>
            </header>

            <section aria-label="Summary statistics">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Summary
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 md:gap-4 xl:grid-cols-4 xl:gap-5">
                <StatTile title="Forms" value={summary.formCount} />
                <StatTile
                  title="Total QTY issued"
                  value={summary.totalLineQty}
                  hint="Sum of line item quantities"
                />
                <StatTile
                  title="Pending / draft"
                  value={summary.pendingCount}
                />
                <StatTile
                  title="Distinct projects"
                  value={summary.uniqueProjects}
                />
              </div>
            </section>

            <section
              className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:gap-6 xl:gap-8"
              aria-label="Charts"
            >
              <ChartCard
                title="Forms per day"
                subtitle="Count by form date within the selected range (days with zero forms are shown)."
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dailyData}
                    margin={{ top: 4, right: 8, left: 0, bottom: 32 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: axis, fontSize: 9 }}
                      angle={-35}
                      textAnchor="end"
                      height={48}
                      interval="preserveStartEnd"
                      tickLine={false}
                      axisLine={{ stroke: grid }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: axis, fontSize: 10 }}
                      width={28}
                      tickLine={false}
                      axisLine={{ stroke: grid }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: dark ? "#18181b" : "#fff",
                        border: `1px solid ${grid}`,
                        borderRadius: "0.5rem",
                        fontSize: "0.75rem",
                      }}
                    />
                    <Bar dataKey="count" name="Forms" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard
                title="Top receivers"
                subtitle="By receiver name + company (form count)."
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={receiversData}
                    margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={grid} horizontal={false} />
                    <XAxis type="number" tick={{ fill: axis, fontSize: 10 }} tickLine={false} axisLine={{ stroke: grid }} />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={100}
                      tick={{ fill: axis, fontSize: 9 }}
                      tickFormatter={(v) =>
                        String(v).length > 14 ? `${String(v).slice(0, 12)}…` : String(v)
                      }
                      tickLine={false}
                      axisLine={{ stroke: grid }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: dark ? "#18181b" : "#fff",
                        border: `1px solid ${grid}`,
                        borderRadius: "0.5rem",
                        fontSize: "0.75rem",
                      }}
                    />
                    <Bar dataKey="count" name="Forms" fill="#0d9488" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard
                title="Most issued items"
                subtitle="By item code + description (total QTY)."
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={itemsData.map((m) => ({
                      name:
                        m.itemCode.length > 10
                          ? `${m.itemCode.slice(0, 8)}…`
                          : m.itemCode,
                      full: `${m.itemCode} — ${m.itemDescription}`,
                      qty: m.qty,
                    }))}
                    margin={{ top: 4, right: 8, left: 0, bottom: 40 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: axis, fontSize: 9 }}
                      angle={-30}
                      textAnchor="end"
                      height={52}
                      tickLine={false}
                      axisLine={{ stroke: grid }}
                    />
                    <YAxis
                      tick={{ fill: axis, fontSize: 10 }}
                      width={32}
                      tickLine={false}
                      axisLine={{ stroke: grid }}
                    />
                    <Tooltip
                      formatter={(v) => [String(v ?? ""), "QTY"]}
                      labelFormatter={(_, payload) =>
                        (payload?.[0]?.payload as { full?: string })?.full ?? ""
                      }
                      contentStyle={{
                        backgroundColor: dark ? "#18181b" : "#fff",
                        border: `1px solid ${grid}`,
                        borderRadius: "0.5rem",
                        fontSize: "0.75rem",
                        maxWidth: 280,
                      }}
                    />
                    <Bar dataKey="qty" name="QTY" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard
                title="Items by category"
                subtitle="Category = first segment of item code, else unit."
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={categoryChartData}
                    margin={{ top: 4, right: 8, left: 0, bottom: 36 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: axis, fontSize: 9 }}
                      angle={-25}
                      textAnchor="end"
                      height={48}
                      tickLine={false}
                      axisLine={{ stroke: grid }}
                    />
                    <YAxis
                      tick={{ fill: axis, fontSize: 10 }}
                      width={32}
                      tickLine={false}
                      axisLine={{ stroke: grid }}
                    />
                    <Tooltip
                      formatter={(v) => [String(v ?? ""), "QTY"]}
                      labelFormatter={(_, payload) =>
                        (payload?.[0]?.payload as { full?: string })?.full ?? ""
                      }
                      contentStyle={{
                        backgroundColor: dark ? "#18181b" : "#fff",
                        border: `1px solid ${grid}`,
                        borderRadius: "0.5rem",
                        fontSize: "0.75rem",
                      }}
                    />
                    <Bar dataKey="qty" name="QTY" radius={[4, 4, 0, 0]}>
                      {categoryChartData.map((row, i) => (
                        <Cell key={i} fill={row.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            </section>

            <section aria-label="Forms in range">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Forms in period ({filtered.length})
              </h3>
              <div className="table-scroll rounded-xl border border-zinc-200 dark:border-zinc-800">
                <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold uppercase tracking-wide text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                      <th className="px-3 py-2">Form ID</th>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Receiver</th>
                      <th className="px-3 py-2">Project</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-3 py-8 text-center text-zinc-500 dark:text-zinc-400"
                        >
                          No forms in this date range.
                        </td>
                      </tr>
                    ) : (
                      filtered.map((f) => (
                        <tr
                          key={f.id}
                          className="border-b border-zinc-100 dark:border-zinc-800/80"
                        >
                          <td className="px-3 py-2 font-mono text-xs">
                            {f.id.length > 14 ? `${f.id.slice(0, 12)}…` : f.id}
                          </td>
                          <td className="px-3 py-2 tabular-nums">
                            {formEffectiveDate(f)}
                          </td>
                          <td className="max-w-[180px] truncate px-3 py-2">
                            {f.receiverName}
                          </td>
                          <td className="max-w-[160px] truncate px-3 py-2">
                            {f.project}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {totalItemsInForm(f)}
                          </td>
                          <td className="px-3 py-2">{f.status ?? "—"}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </>
      ) : !loading ? (
        <p className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50/50 px-4 py-8 text-center text-sm text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900/30 dark:text-zinc-400">
          Choose a date range and click <strong>Generate report</strong> to see
          statistics, charts, and the forms table.
        </p>
      ) : null}
    </div>
  );
}
