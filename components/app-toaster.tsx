"use client";

import { Toaster } from "react-hot-toast";
import { TOAST_DURATION_MS } from "@/lib/toast";

export function AppToaster() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: TOAST_DURATION_MS,
        className:
          "!text-sm !shadow-lg !border !border-zinc-200 !bg-white !text-zinc-900 dark:!border-zinc-700 dark:!bg-zinc-900 dark:!text-zinc-50",
        success: {
          duration: TOAST_DURATION_MS,
          className:
            "!border !border-emerald-300 !bg-emerald-50 !text-emerald-950 dark:!border-emerald-700 dark:!bg-emerald-950/90 dark:!text-emerald-50",
          iconTheme: {
            primary: "#059669",
            secondary: "#ecfdf5",
          },
        },
        error: {
          duration: TOAST_DURATION_MS,
          className:
            "!border !border-red-300 !bg-red-50 !text-red-950 dark:!border-red-800 dark:!bg-red-950/90 dark:!text-red-50",
          iconTheme: {
            primary: "#dc2626",
            secondary: "#fef2f2",
          },
        },
        loading: {
          duration: Infinity,
          className:
            "!border !border-zinc-300 !bg-zinc-50 !text-zinc-900 dark:!border-zinc-600 dark:!bg-zinc-800 dark:!text-zinc-50",
        },
      }}
      containerClassName="!z-[10000]"
    />
  );
}
