import { cn } from "@/lib/cn";

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-md bg-zinc-200 dark:bg-zinc-700",
        className
      )}
      {...props}
    />
  );
}

/** Stat / summary tiles */
export function StatCardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-4 md:gap-5 xl:grid-cols-4 xl:gap-5"
      aria-hidden
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
        >
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-3 h-9 w-20" />
        </div>
      ))}
    </div>
  );
}

/** Chart / wide card block */
export function PanelSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 lg:p-6",
        className
      )}
      aria-hidden
    >
      <Skeleton className="h-5 w-48" />
      <Skeleton className="mt-2 h-3 w-full max-w-md" />
      <Skeleton className="mt-6 h-[min(22rem,55vw)] min-h-[200px] w-full rounded-lg" />
    </div>
  );
}

/** Table with header + N body rows */
export function TableSkeleton({
  rows = 6,
  cols = 5,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <div
      className="table-scroll rounded-xl border border-zinc-200 dark:border-zinc-800"
      role="status"
      aria-label="Loading table"
    >
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/80">
          <tr>
            {Array.from({ length: cols }).map((_, c) => (
              <th key={c} className="px-3 py-3">
                <Skeleton className="h-4 w-16" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, r) => (
            <tr
              key={r}
              className="border-b border-zinc-100 last:border-0 dark:border-zinc-800"
            >
              {Array.from({ length: cols }).map((_, c) => (
                <td key={c} className="px-3 py-3">
                  <Skeleton
                    className={cn("h-4", c === 0 ? "w-28" : "w-full max-w-[120px]")}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function FormPageSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      <Skeleton className="h-8 w-64 max-w-full" />
      <Skeleton className="h-4 w-full max-w-xl" />
      <Skeleton className="h-[min(60vh,480px)] w-full max-w-5xl rounded-lg border border-zinc-200 dark:border-zinc-800" />
    </div>
  );
}
