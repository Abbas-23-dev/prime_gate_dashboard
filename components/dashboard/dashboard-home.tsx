"use client";

import Link from "next/link";
import { limit, orderBy } from "firebase/firestore";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiArrowRight,
  FiDownload,
  FiFileText,
  FiPlus,
  FiRefreshCw,
} from "react-icons/fi";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getDocuments } from "@/lib/firebase";
import {
  buildDailyFormCounts,
  computeDashboardStats,
  isPendingStatus,
  MATERIAL_FORMS_COLLECTION,
  parseFormDate,
  totalItemsInForm,
  type FormRow,
} from "@/lib/dashboard-form-utils";
import { useTheme } from "@/components/theme-provider";
import {
  PanelSkeleton,
  StatCardSkeleton,
  TableSkeleton,
} from "@/components/ui/skeleton";

function StatCard({
  title,
  value,
  loading,
  hint,
}: {
  title: string;
  value: string | number;
  loading: boolean;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 sm:text-sm">
        {title}
      </p>
      {hint ? (
        <p className="mt-0.5 text-xs text-zinc-400 dark:text-zinc-500">{hint}</p>
      ) : null}
      <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-3xl lg:text-4xl">
        {loading ? (
          <span className="inline-block h-9 w-16 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700" />
        ) : (
          value
        )}
      </p>
    </div>
  );
}

function FormsChart({
  data,
  dark,
}: {
  data: { label: string; count: number }[];
  dark: boolean;
}) {
  const axis = dark ? "#a1a1aa" : "#71717a";
  const grid = dark ? "#3f3f46" : "#e4e4e7";
  const stroke = dark ? "#6366f1" : "#4f46e5";
  const fill = dark ? "rgba(99, 102, 241, 0.25)" : "rgba(79, 70, 229, 0.2)";

  return (
    <div className="h-[min(22rem,55vw)] w-full min-h-[220px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: axis, fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: grid }}
            interval="preserveStartEnd"
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: axis, fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: grid }}
            width={36}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: dark ? "#18181b" : "#fff",
              border: `1px solid ${dark ? "#3f3f46" : "#e4e4e7"}`,
              borderRadius: "0.5rem",
              fontSize: "0.875rem",
            }}
            labelStyle={{ color: axis }}
          />
          <Area
            type="monotone"
            dataKey="count"
            name="Forms"
            stroke={stroke}
            fill={fill}
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DashboardHome() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const [forms, setForms] = useState<FormRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadForms = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const rows = await getDocuments<FormRow>(
        MATERIAL_FORMS_COLLECTION,
        orderBy("createdAt", "desc"),
        limit(200)
      );
      setForms(rows);
    } catch {
      setForms([]);
      setLoadError(
        "Could not load forms. Check your connection, Firestore rules, and the collection name."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadForms();
  }, [loadForms]);

  const stats = useMemo(() => computeDashboardStats(forms), [forms]);
  const chartData = useMemo(() => buildDailyFormCounts(forms, 30), [forms]);
  const recentFive = useMemo(() => forms.slice(0, 5), [forms]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 lg:space-y-8">
      <div>
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">
          Overview of material issue forms and activity.
        </p>
        {loadError ? (
          <div className="mt-3 flex flex-col gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-amber-900 dark:text-amber-100">{loadError}</p>
            <button
              type="button"
              onClick={() => void loadForms()}
              className="touch-btn inline-flex shrink-0 gap-2 self-start border border-amber-300 bg-white px-3 text-xs font-semibold text-amber-950 hover:bg-amber-100 sm:self-auto sm:text-sm dark:border-amber-700 dark:bg-amber-900 dark:text-amber-50 dark:hover:bg-amber-800"
            >
              <FiRefreshCw className="h-4 w-4" aria-hidden />
              Retry
            </button>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/dashboard/create-form"
          className="touch-btn bg-zinc-900 text-white shadow-sm transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <FiPlus className="h-4 w-4" aria-hidden />
          Create new form
        </Link>
        <Link
          href="/dashboard/view-forms"
          className="touch-btn border border-zinc-300 bg-white text-zinc-800 shadow-sm transition hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
        >
          <FiFileText className="h-4 w-4" aria-hidden />
          View all forms
          <FiArrowRight className="h-4 w-4 opacity-70" aria-hidden />
        </Link>
        <Link
          href="/dashboard/reports"
          className="touch-btn border border-zinc-300 bg-white text-zinc-800 shadow-sm transition hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
        >
          <FiDownload className="h-4 w-4" aria-hidden />
          Export report
        </Link>
      </div>

      {loading ? (
        <StatCardSkeleton count={4} />
      ) : (
        <section
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-4 md:gap-5 xl:grid-cols-4 xl:gap-5"
          aria-label="Statistics"
        >
          <StatCard
            title="Total forms today"
            value={stats.today}
            loading={false}
          />
          <StatCard
            title="Total forms this month"
            value={stats.thisMonth}
            loading={false}
          />
          <StatCard
            title="Total items issued"
            hint="Sum of line qty · this month"
            value={stats.itemsThisMonth}
            loading={false}
          />
          <StatCard
            title="Pending forms"
            value={stats.pending}
            loading={false}
          />
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-6 lg:gap-8 xl:gap-10">
        {loading ? (
          <>
            <PanelSkeleton />
            <section
              className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 lg:p-6"
              aria-busy
            >
              <div className="flex flex-wrap items-end justify-between gap-2">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50 md:text-lg">
                  Recent forms
                </h2>
              </div>
              <div className="mt-4">
                <TableSkeleton rows={5} cols={5} />
              </div>
            </section>
          </>
        ) : (
          <>
        <section
          className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 lg:p-6"
          aria-labelledby="chart-heading"
        >
          <h2
            id="chart-heading"
            className="text-base font-semibold text-zinc-900 dark:text-zinc-50 md:text-lg"
          >
            Forms created (last 30 days)
          </h2>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Daily count based on{" "}
            <span className="font-medium">createdAt</span> on each form.
          </p>
          <div className="mt-4">
            <FormsChart data={chartData} dark={dark} />
          </div>
        </section>

        <section
          className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 lg:p-6"
          aria-labelledby="recent-heading"
        >
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2
              id="recent-heading"
              className="text-base font-semibold text-zinc-900 dark:text-zinc-50 md:text-lg"
            >
              Recent forms
            </h2>
            <Link
              href="/dashboard/view-forms"
              className="inline-flex min-h-11 items-center text-sm font-medium text-indigo-600 hover:text-indigo-500 md:text-base dark:text-indigo-400 dark:hover:text-indigo-300"
            >
              View all
            </Link>
          </div>
          <div className="table-scroll mt-4 rounded-lg border border-zinc-200 dark:border-zinc-700">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800/80">
                  <th className="px-3 py-2.5 font-medium text-zinc-600 dark:text-zinc-400">
                    Date
                  </th>
                  <th className="px-3 py-2.5 font-medium text-zinc-600 dark:text-zinc-400">
                    Project
                  </th>
                  <th className="px-3 py-2.5 font-medium text-zinc-600 dark:text-zinc-400">
                    Receiver
                  </th>
                  <th className="px-3 py-2.5 font-medium text-zinc-600 dark:text-zinc-400">
                    Items
                  </th>
                  <th className="px-3 py-2.5 font-medium text-zinc-600 dark:text-zinc-400">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {recentFive.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-10 text-center text-zinc-500">
                      No forms yet. Create one to see it here.
                    </td>
                  </tr>
                ) : (
                  recentFive.map((row) => {
                    const d = parseFormDate(row.createdAt);
                    const dateLabel = d
                      ? d.toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "—";
                    const raw = row.status?.trim();
                    const statusLabel = isPendingStatus(row.status)
                      ? "Pending"
                      : raw
                        ? raw.charAt(0).toUpperCase() +
                          raw.slice(1).toLowerCase()
                        : "Complete";
                    return (
                      <tr
                        key={row.id}
                        className="border-b border-zinc-100 last:border-0 dark:border-zinc-800"
                      >
                        <td className="whitespace-nowrap px-3 py-2.5 text-zinc-800 dark:text-zinc-200">
                          {dateLabel}
                        </td>
                        <td className="max-w-[140px] truncate px-3 py-2.5 text-zinc-800 dark:text-zinc-200">
                          {row.project || "—"}
                        </td>
                        <td className="max-w-[140px] truncate px-3 py-2.5 text-zinc-800 dark:text-zinc-200">
                          {row.receiverName || row.receiverCompany || "—"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-zinc-800 dark:text-zinc-200">
                          {totalItemsInForm(row)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                              isPendingStatus(row.status)
                                ? "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100"
                                : "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100"
                            }`}
                          >
                            {statusLabel}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
          </>
        )}
      </div>
    </div>
  );
}
