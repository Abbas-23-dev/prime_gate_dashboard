import dynamic from "next/dynamic";
import { TableSkeleton } from "@/components/ui/skeleton";

const ViewFormsClient = dynamic(
  () => import("@/components/view-forms/view-forms-page"),
  {
    loading: () => (
      <div className="mx-auto max-w-6xl space-y-6 pb-12" aria-busy>
        <div className="h-10 w-64 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-700" />
        <TableSkeleton rows={10} cols={8} />
      </div>
    ),
  }
);

export default function ViewFormsPage() {
  return <ViewFormsClient />;
}
