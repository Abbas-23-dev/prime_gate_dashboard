import toast from "react-hot-toast";

/** Matches `<Toaster toastOptions={{ duration }} />` (3s). */
export const TOAST_DURATION_MS = 3000;

/** Warning-style toast (react-hot-toast has no `toast.warning` built-in). */
export function toastWarning(message: string) {
  return toast(message, {
    duration: TOAST_DURATION_MS,
    icon: "⚠️",
    className:
      "!border !border-amber-400 !bg-amber-50 !text-amber-950 dark:!border-amber-600 dark:!bg-amber-950/90 dark:!text-amber-50",
  });
}

/** Short info toast for secondary actions (export, reload, etc.). */
export function toastInfo(message: string) {
  return toast(message, {
    duration: TOAST_DURATION_MS,
    icon: "ℹ️",
    className:
      "!border !border-sky-300 !bg-sky-50 !text-sky-950 dark:!border-sky-700 dark:!bg-sky-950/90 dark:!text-sky-50",
  });
}

export { toast };
