"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";

type ProtectedRouteProps = {
  children: React.ReactNode;
  /** When true, only users whose `role` is admin (case-insensitive) may access the route. */
  requireAdmin?: boolean;
};

export function ProtectedRoute({
  children,
  requireAdmin = false,
}: ProtectedRouteProps) {
  const { user, loading, isAdmin } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      const q = new URLSearchParams({ from: pathname || "/" });
      router.replace(`/login?${q.toString()}`);
      return;
    }
    if (requireAdmin && !isAdmin) {
      router.replace("/");
    }
  }, [user, loading, isAdmin, requireAdmin, router, pathname]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] flex-1 items-center justify-center">
        <div
          className="h-9 w-9 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700 dark:border-zinc-600 dark:border-t-zinc-200"
          role="status"
          aria-label="Loading"
        />
      </div>
    );
  }

  if (!user) return null;
  if (requireAdmin && !isAdmin) return null;

  return <>{children}</>;
}
