"use client";

import Link from "next/link";
import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/components/auth-provider";

function AdminContent() {
  const { user, signOut } = useAuth();

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-6 px-4 py-16">
      <div>
        <h1 className="page-title">Admin</h1>
        <p className="page-subtitle">
          Signed in as {user?.email} ({user?.role})
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link
          href="/"
          className="touch-btn border border-zinc-300 px-4 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-900"
        >
          Home
        </Link>
        <button
          type="button"
          onClick={() => signOut()}
          className="touch-btn bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Log out
        </button>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <ProtectedRoute requireAdmin>
      <AdminContent />
    </ProtectedRoute>
  );
}
