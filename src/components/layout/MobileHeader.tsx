"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Bell, ChevronDown, Menu, Moon, Search, Sun } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { GlobalSearchModal } from "./GlobalSearchModal";
import { MOTION_EASING } from "@/lib/motion";

interface MobileHeaderProps {
  onOpenDrawer: () => void;
}

export function MobileHeader({ onOpenDrawer }: MobileHeaderProps) {
  const { user, isPlatformAdmin, activeOrgId, activeOrgName, memberships, switchWorkspace } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [isWorkspaceOpen, setIsWorkspaceOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [reminders, setReminders] = useState<any[]>([]);
  const [alertTotal, setAlertTotal] = useState(0);

  useEffect(() => {
    if (!activeOrgId) return;
    fetch("/api/reminders")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setReminders(d.reminders || []);
          setAlertTotal(d.totalAlerts || 0);
        }
      })
      .catch(() => {});
  }, [activeOrgId]);

  const initials = (user?.displayName || user?.email || "U")
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-[#CBEAEC] bg-white/95 px-3 sm:px-5 backdrop-blur-md dark:border-[#173B4B] dark:bg-[#0E2530]/95 select-none transition-colors">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenDrawer}
            className="lg:hidden flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F5FCFD] border border-[#CBEAEC] text-[#102B3B] hover:bg-[#DDF7F8] hover:text-[#006C78] transition-colors dark:bg-[#123341] dark:border-[#173B4B] dark:text-[#EBF9FA]"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link href="/" className="hidden sm:flex lg:hidden items-center gap-1.5">
            <Logo size="sm" showText={true} />
          </Link>
        </div>

        {/* Live Workspace Selector */}
        <div className="relative flex flex-col items-center">
          <button
            type="button"
            onClick={() => setIsWorkspaceOpen((prev) => !prev)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl hover:bg-[#F5FCFD] dark:hover:bg-[#123341] text-xs font-extrabold text-[#102B3B] dark:text-[#EBF9FA] transition-colors"
            aria-label="Switch active organization workspace"
          >
            <span className="truncate max-w-[165px] sm:max-w-[240px]">
              {activeOrgName || (isPlatformAdmin ? "Platform Console" : "Workspace")}
            </span>
            {memberships.length > 1 && <ChevronDown className="h-3.5 w-3.5 text-[#008C95] dark:text-[#10BDB9]" />}
          </button>

          <AnimatePresence>
            {isWorkspaceOpen && memberships.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.97 }}
                transition={MOTION_EASING.springSoft}
                className="absolute top-full mt-1.5 w-64 rounded-3xl border border-[#CBEAEC] bg-white p-2.5 shadow-xl dark:border-[#173B4B] dark:bg-[#0E2530] z-50 text-left"
              >
                <span className="text-[10px] uppercase font-extrabold text-[#4F6B7A] dark:text-[#8EB7C2] px-2.5 py-1 block">
                  Authorized Workspaces
                </span>
                {memberships.map((m) => (
                  <button
                    key={m.organizationId}
                    type="button"
                    onClick={async () => {
                      setIsWorkspaceOpen(false);
                      if (m.organizationId !== activeOrgId) {
                        await switchWorkspace(m.organizationId);
                      }
                    }}
                    className={`w-full text-left text-xs px-3 py-2 rounded-2xl font-bold flex items-center justify-between transition-colors ${
                      m.organizationId === activeOrgId
                        ? "bg-[#DDF7F8] text-[#006C78] dark:bg-[#123341] dark:text-[#10BDB9]"
                        : "text-[#102B3B] hover:bg-[#F5FCFD] dark:text-[#EBF9FA] dark:hover:bg-[#123341]/70"
                    }`}
                  >
                    <span className="truncate">{m.organizationName}</span>
                    <span className="text-[10px] uppercase opacity-75">{m.roleSlug}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 relative">
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            aria-label="Open natural-language search"
            className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#F5FCFD] border border-[#CBEAEC] text-[#102B3B] hover:bg-[#DDF7F8] dark:bg-[#123341] dark:border-[#173B4B] dark:text-[#EBF9FA] transition-colors"
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#F5FCFD] border border-[#CBEAEC] text-[#102B3B] hover:bg-[#DDF7F8] dark:bg-[#123341] dark:border-[#173B4B] dark:text-[#EBF9FA] transition-colors"
          >
            {theme === "dark" ? <Sun className="h-4 w-4 text-[#FFB52E]" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setIsNotificationsOpen((p) => !p)}
            aria-label="Open notification center"
            className="relative flex h-9 w-9 items-center justify-center rounded-2xl bg-[#F5FCFD] border border-[#CBEAEC] text-[#102B3B] hover:bg-[#DDF7F8] dark:bg-[#123341] dark:border-[#173B4B] dark:text-[#EBF9FA] transition-colors"
          >
            <Bell className="h-4 w-4" />
            {alertTotal > 0 && (
              <motion.span
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#EF5350] text-white text-[9px] font-black flex items-center justify-center"
              >
                {alertTotal > 9 ? "9+" : alertTotal}
              </motion.span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open user profile menu"
            className="h-9 w-9 rounded-full bg-teal-cta text-white text-xs font-black flex items-center justify-center shrink-0 shadow-soft"
          >
            {initials}
          </button>

          <AnimatePresence>
            {isNotificationsOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.96 }}
                transition={MOTION_EASING.springSoft}
                className="absolute right-0 top-12 w-72 rounded-3xl border border-[#CBEAEC] bg-white p-3.5 shadow-2xl dark:border-[#173B4B] dark:bg-[#0E2530] z-50 space-y-2.5"
              >
                <div className="flex items-center justify-between border-b border-[#CBEAEC] dark:border-[#173B4B] pb-2">
                  <span className="text-xs font-black text-[#102B3B] dark:text-[#EBF9FA]">
                    Notification Center
                  </span>
                  <Link
                    href="/tasks"
                    onClick={() => setIsNotificationsOpen(false)}
                    className="text-[10px] font-extrabold text-[#008C95] dark:text-[#10BDB9] hover:underline"
                  >
                    View All
                  </Link>
                </div>
                {reminders.length === 0 ? (
                  <p className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2] py-2">
                    All caught up — no pending alerts.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-64 overflow-y-auto">
                    {reminders.map((rem, i) => (
                      <Link
                        key={i}
                        href={rem.href}
                        onClick={() => setIsNotificationsOpen(false)}
                        className="block p-2.5 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] hover:bg-[#DDF7F8]/60 transition-colors"
                      >
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
                          <AlertTriangle className="h-3.5 w-3.5 text-[#FFB52E] shrink-0" />
                          <span>{rem.title}</span>
                        </div>
                        <p className="text-[10px] text-[#4F6B7A] dark:text-[#8EB7C2] mt-0.5">{rem.detail}</p>
                      </Link>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      <GlobalSearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
}
