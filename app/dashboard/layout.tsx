"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import { OfflineBanner } from "@/components/offline-banner";
import { ProtectedRoute } from "@/components/protected-route";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <DashboardShell>
        <OfflineBanner />
        {children}
      </DashboardShell>
    </ProtectedRoute>
  );
}
