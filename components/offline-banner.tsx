"use client";

import { useEffect, useState } from "react";
import { FiWifiOff } from "react-icons/fi";

export function OfflineBanner() {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    setOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    function on() {
      setOnline(true);
    }
    function off() {
      setOnline(false);
    }
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  if (online) return null;

  return (
    <div
      role="alert"
      data-print-exclude
      className="sticky top-0 z-[35] flex items-center justify-center gap-2 border-b border-amber-300 bg-amber-100 px-3 py-2.5 text-center text-sm font-medium text-amber-950 dark:border-amber-800 dark:bg-amber-950/90 dark:text-amber-100"
    >
      <FiWifiOff className="h-4 w-4 shrink-0" aria-hidden />
      You are offline. Changes may not save until your connection returns.
    </div>
  );
}
