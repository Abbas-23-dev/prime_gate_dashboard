"use client";

import { useEffect } from "react";

/**
 * Warn when closing or refreshing the tab while the form has unsaved edits.
 * In-app route changes are not intercepted (Next.js App Router has no stable route blocker).
 */
export function useBeforeUnloadWhenDirty(
  isDirty: boolean,
  isSubmitting: boolean
) {
  useEffect(() => {
    if (!isDirty || isSubmitting) return;
    function onBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty, isSubmitting]);
}
