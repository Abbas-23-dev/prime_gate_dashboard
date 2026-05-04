"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FiBarChart2,
  FiBell,
  FiFileText,
  FiHome,
  FiLogOut,
  FiMenu,
  FiMoon,
  FiSettings,
  FiSun,
  FiX,
} from "react-icons/fi";
import { useAuth } from "@/components/auth-provider";
import { useTheme } from "@/components/theme-provider";
import Image from "next/image";

const nav = [
  { href: "/dashboard", label: "Dashboard", Icon: FiHome },
  { href: "/dashboard/create-form", label: "Create Form", Icon: FiFileText },
  { href: "/dashboard/view-forms", label: "View Forms", Icon: FiFileText },
  { href: "/dashboard/reports", label: "Reports", Icon: FiBarChart2 },
] as const;

function NavLinks({
  onNavigate,
  className,
  "aria-label": ariaLabel,
}: {
  onNavigate?: () => void;
  className?: string;
  "aria-label"?: string;
}) {
  const pathname = usePathname();

  return (
    <nav className={className} aria-label={ariaLabel}>
      <ul className="space-y-1">
        {nav.map(({ href, label, Icon }) => {
          const active =
            href === "/dashboard"
              ? pathname === href
              : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                  active
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                }`}
              >
                <Icon className="h-5 w-5 shrink-0 opacity-90" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setProfileOpen(false);
        setNotifOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    function onPointerDown(e: MouseEvent | PointerEvent) {
      const t = e.target as Node;
      if (profileRef.current && !profileRef.current.contains(t)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(t)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const initials =
    user?.name
      ?.split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() ||
    user?.email?.slice(0, 2).toUpperCase() ||
    "?";

  return (
    <div className="dashboard-layout-root flex min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {mobileOpen ? (
        <button
          type="button"
          data-print-exclude
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          aria-label="Close menu"
          onClick={closeMobile}
        />
      ) : null}

      <aside
        data-print-exclude
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-zinc-200 bg-white transition-transform duration-200 ease-out dark:border-zinc-800 dark:bg-zinc-900 md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-zinc-200 px-4 dark:border-zinc-800 md:hidden">
          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            Menu
          </span>
          <button
            type="button"
            className="touch-icon text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            onClick={closeMobile}
            aria-label="Close navigation"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>
        <div className="hidden h-14 items-center border-b border-zinc-200 px-4 dark:border-zinc-800 md:flex">
          <Link
            href="/dashboard"
            className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-50"
            onClick={closeMobile}
          >
            <Image src="/prime-gate-logo.png" alt="Prime Gate" width={100} height={100} />
          </Link>
        </div>
        <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-4">
          <div className="md:hidden">
            <Link
              href="/dashboard"
              className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-50"
              onClick={closeMobile}
            >
              Prime Gate
            </Link>
          </div>
          <NavLinks
            onNavigate={closeMobile}
            className="flex-1"
            aria-label="Main navigation"
          />
          <div className="mt-auto border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <Link
              href="/dashboard/settings"
              onClick={closeMobile}
              className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <FiSettings className="h-5 w-5 shrink-0" aria-hidden />
              Settings
            </Link>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-1 flex-col md:pl-72">
        <header
          data-print-exclude
          className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-zinc-200 bg-white/95 px-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95 sm:px-4"
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="touch-icon text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800 md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <FiMenu className="h-5 w-5" />
            </button>
            <span className="hidden text-sm font-medium text-zinc-500 dark:text-zinc-400 sm:inline md:text-base">
              Dashboard
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="touch-icon text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
              aria-label={
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
            >
              {theme === "dark" ? (
                <FiSun className="h-5 w-5" />
              ) : (
                <FiMoon className="h-5 w-5" />
              )}
            </button>

            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="touch-icon relative text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                aria-expanded={notifOpen}
                aria-haspopup="true"
                aria-label="Notifications"
              >
                <FiBell className="h-5 w-5" aria-hidden />
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-zinc-900" />
              </button>
              {notifOpen ? (
                <div
                  className="absolute right-0 mt-2 w-72 origin-top-right rounded-xl border border-zinc-200 bg-white py-3 shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
                  role="dialog"
                  aria-label="Notifications"
                >
                  <p className="px-4 text-sm text-zinc-500 dark:text-zinc-400">
                    No new notifications.
                  </p>
                </div>
              ) : null}
            </div>

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex min-h-11 items-center gap-2 rounded-lg py-1 pl-1 pr-2 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                aria-expanded={profileOpen}
                aria-haspopup="true"
                aria-label="User menu"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-xs font-semibold text-zinc-800 dark:bg-zinc-700 dark:text-zinc-100">
                  {initials}
                </span>
                <span className="hidden max-w-[140px] truncate text-left text-sm font-medium text-zinc-800 dark:text-zinc-100 lg:block">
                  {user?.name || user?.email || "Account"}
                </span>
              </button>
              {profileOpen ? (
                <div
                  className="absolute right-0 mt-2 w-56 origin-top-right rounded-xl border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
                  role="menu"
                >
                  <div className="border-b border-zinc-100 px-4 py-3 dark:border-zinc-800">
                    <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-50">
                      {user?.name || "User"}
                    </p>
                    <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                      {user?.email}
                    </p>
                    <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
                      Role: {user?.role}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    className="flex min-h-11 w-full items-center gap-2 px-4 text-left text-sm text-red-600 hover:bg-zinc-50 dark:text-red-400 dark:hover:bg-zinc-800/80"
                    onClick={() => {
                      setProfileOpen(false);
                      void signOut();
                    }}
                  >
                    <FiLogOut className="h-4 w-4" aria-hidden />
                    Log out
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main
          data-print-main
          className="flex-1 p-3 sm:p-4 md:p-6 lg:p-8 xl:p-10 print:p-0 print:md:p-0"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
