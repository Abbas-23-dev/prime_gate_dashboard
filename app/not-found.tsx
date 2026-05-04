import Link from "next/link";
import { FiArrowLeft, FiHome } from "react-icons/fi";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <p className="text-6xl font-bold tabular-nums text-zinc-300 dark:text-zinc-600">
        404
      </p>
      <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
        Page not found
      </h1>
      <p className="max-w-sm text-sm text-zinc-600 dark:text-zinc-400">
        The page you requested does not exist or was moved.
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <Link
          href="/dashboard"
          className="touch-btn inline-flex gap-2 bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <FiHome className="h-4 w-4" aria-hidden />
          Dashboard
        </Link>
        <Link
          href="/"
          className="touch-btn inline-flex gap-2 border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
        >
          <FiArrowLeft className="h-4 w-4" aria-hidden />
          Root
        </Link>
      </div>
    </div>
  );
}
