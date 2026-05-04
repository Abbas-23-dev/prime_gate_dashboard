"use client";

import { useEffect } from "react";

/** Ctrl+P / Cmd+P triggers print (after preventing browser default). */
export function usePrintHotkey(
  onPrint: () => void,
  enabled: boolean = true
) {
  useEffect(() => {
    if (!enabled) return;
    function onKeyDown(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "p") return;
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, select, [contenteditable=true]")) {
        return;
      }
      e.preventDefault();
      onPrint();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled, onPrint]);
}
