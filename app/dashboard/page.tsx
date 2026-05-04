import dynamic from "next/dynamic";
import {
  PanelSkeleton,
  StatCardSkeleton,
  TableSkeleton,
} from "@/components/ui/skeleton";

const DashboardHome = dynamic(
  () =>
    import("@/components/dashboard/dashboard-home").then((m) => ({
      default: m.DashboardHome,
    })),
  {
    loading: () => (
      <div className="mx-auto max-w-6xl space-y-8 pb-12" aria-busy>
        <div className="h-10 w-56 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-700" />
        <StatCardSkeleton count={4} />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:gap-6 xl:gap-8">
          <PanelSkeleton />
        </div>
        <TableSkeleton rows={8} cols={4} />
      </div>
    ),
  }
);

export default function DashboardHomePage() {
  return <DashboardHome />;
}
