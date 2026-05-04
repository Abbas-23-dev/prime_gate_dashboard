import dynamic from "next/dynamic";
import {
  PanelSkeleton,
  StatCardSkeleton,
  TableSkeleton,
} from "@/components/ui/skeleton";

const ReportsDashboard = dynamic(
  () => import("@/components/reports/reports-page"),
  {
    loading: () => (
      <div className="mx-auto max-w-6xl space-y-8 pb-12" aria-busy>
        <div className="h-10 w-48 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-700" />
        <div className="h-24 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-700" />
        <StatCardSkeleton count={4} />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:gap-6 xl:gap-8">
          <PanelSkeleton />
          <PanelSkeleton />
          <PanelSkeleton />
          <PanelSkeleton />
        </div>
        <TableSkeleton rows={6} cols={6} />
      </div>
    ),
  }
);

export default function ReportsPage() {
  return <ReportsDashboard />;
}
