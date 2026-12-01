"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, Bell, ChevronDown, Sun, Moon, Search, AlertTriangle } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { GlobalSearchModal } from "./GlobalSearchModal";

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
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-[#DCE4EA] bg-white/95 px-3 sm:px-4 backdrop-blur-md dark:border-[#1F3946] dark:bg-[#12232D]/95 select-none transition-colors">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenDrawer}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F7FA] border border-[#DCE4EA] text-[#172B3A] hover:bg-[#E6F4F3] hover:text-[#123B4A] transition-colors dark:bg-[#17303C] dark:border-[#1F3946] dark:text-[#F0F6F9]"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link href="/" className="hidden sm:flex items-center gap-1.5">
            <Logo size="sm" showText={false} />
            <span className="text-sm font-black text-[#172B3A] dark:text-[#F0F6F9]">
              ElderCare<span className="text-[#168C83]">OS</span>
            </span>
          </Link>
        </div>

        {/* Center: Live Workspace Selector */}
        <div className="relative flex flex-col items-center">
          <button
            type="button"
            onClick={() => setIsWorkspaceOpen((prev) => !prev)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-xl hover:bg-[#F5F7FA] dark:hover:bg-[#17303C] text-xs font-bold text-[#172B3A] dark:text-[#F0F6F9]"
            aria-label="Switch active organization workspace"
          >
            <span className="truncate max-w-[155px] sm:max-w-[220px]">
              {activeOrgName || (isPlatformAdmin ? "Platform Console" : "Workspace")}
            </span>
            {memberships.length > 1 && <ChevronDown className="h-3.5 w-3.5 text-[#516472]" />}
          </button>

          {isWorkspaceOpen && memberships.length > 0 && (
            <div className="absolute top-full mt-1 w-60 rounded-2xl border border-[#DCE4EA] bg-white p-2 shadow-xl dark:border-[#1F3946] dark:bg-[#12232D] z-50 text-left">
              <span className="text-[10px] uppercase font-bold text-[#516472] dark:text-[#9BB4C2] px-2 py-1 block">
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
                  className={`w-full text-left text-xs px-2.5 py-2 rounded-xl font-semibold flex items-center justify-between ${
                    m.organizationId === activeOrgId
                      ? "bg-[#E6F4F3] text-[#123B4A] dark:bg-[#17303C] dark:text-[#89C9C3]"
                      : "text-[#172B3A] hover:bg-[#F5F7FA] dark:text-[#F0F6F9] dark:hover:bg-[#17303C]/60"
                  }`}
                >
                  <span className="truncate">{m.organizationName}</span>
                  <span className="text-[10px] uppercase opacity-75">{m.roleSlug}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Controls: Search, Theme, Notifications, Avatar */}
        <div className="flex items-center gap-1.5 relative">
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            aria-label="Open natural-language search"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5F7FA] border border-[#DCE4EA] text-[#172B3A] hover:bg-[#E6F4F3] dark:bg-[#17303C] dark:border-[#1F3946] dark:text-[#F0F6F9]"
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5F7FA] border border-[#DCE4EA] text-[#172B3A] hover:bg-[#E6F4F3] dark:bg-[#17303C] dark:border-[#1F3946] dark:text-[#F0F6F9]"
          >
            {theme === "dark" ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setIsNotificationsOpen((p) => !p)}
            aria-label="Open notification center"
            className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5F7FA] border border-[#DCE4EA] text-[#172B3A] hover:bg-[#E6F4F3] dark:bg-[#17303C] dark:border-[#1F3946] dark:text-[#F0F6F9]"
          >
            <Bell className="h-4 w-4" />
            {alertTotal > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#DC3545] text-white text-[9px] font-black flex items-center justify-center">
                {alertTotal > 9 ? "9+" : alertTotal}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open user profile menu"
            className="h-9 w-9 rounded-full bg-[#123B4A] dark:bg-[#168C83] text-white text-xs font-black flex items-center justify-center shrink-0"
          >
            {initials}
          </button>

          {isNotificationsOpen && (
            <div className="absolute right-0 top-12 w-72 rounded-2xl border border-[#DCE4EA] bg-white p-3 shadow-xl dark:border-[#1F3946] dark:bg-[#12232D] z-50 space-y-2">
              <div className="flex items-center justify-between border-b border-[#DCE4EA] dark:border-[#1F3946] pb-2">
                <span className="text-xs font-black text-[#172B3A] dark:text-[#F0F6F9]">
                  Notification Center
                </span>
                <Link
                  href="/tasks"
                  onClick={() => setIsNotificationsOpen(false)}
                  className="text-[10px] font-bold text-[#168C83] hover:underline"
                >
                  View All
                </Link>
              </div>
              {reminders.length === 0 ? (
                <p className="text-[11px] text-[#516472] dark:text-[#9BB4C2] py-2">
                  All caught up — no pending alerts.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {reminders.map((rem, i) => (
                    <Link
                      key={i}
                      href={rem.href}
                      onClick={() => setIsNotificationsOpen(false)}
                      className="block p-2 rounded-xl bg-[#F5F7FA] dark:bg-[#17303C] hover:opacity-90"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#172B3A] dark:text-[#F0F6F9]">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                        <span>{rem.title}</span>
                      </div>
                      <p className="text-[10px] text-[#516472] dark:text-[#9BB4C2] mt-0.5">{rem.detail}</p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      <GlobalSearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
}
