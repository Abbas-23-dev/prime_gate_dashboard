import Link from "next/link";
import { FiArrowLeft, FiFileText } from "react-icons/fi";

export default function FormNotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-16 text-center">
      <FiFileText
        className="h-14 w-14 text-zinc-300 dark:text-zinc-600"
        aria-hidden
      />
      <p className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
        404
      </p>
      <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
        Form not found
      </h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        This material issue form does not exist or may have been deleted. Check
        the link or open the forms list.
      </p>
      <Link
        href="/dashboard/view-forms"
        className="touch-btn mt-2 inline-flex gap-2 border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
      >
        <FiArrowLeft className="h-4 w-4" aria-hidden />
        Back to forms
      </Link>
    </div>
  );
}
