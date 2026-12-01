"use client";

import React, { useState, useEffect } from "react";
import { MobileHeader } from "./MobileHeader";
import { MobileDrawer } from "./MobileDrawer";
import { MobileBottomNav } from "./MobileBottomNav";
import { QuickActionSheet } from "./QuickActionSheet";
import { Sidebar } from "./Sidebar";
import { Smartphone, Monitor, WifiOff } from "lucide-react";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);
  const [isMobileFrameView, setIsMobileFrameView] = useState(true);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const syncStatus = () => setIsOffline(!navigator.onLine);
    syncStatus();
    window.addEventListener("online", syncStatus);
    window.addEventListener("offline", syncStatus);
    return () => {
      window.removeEventListener("online", syncStatus);
      window.removeEventListener("offline", syncStatus);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1820] text-[#172B3A] dark:text-[#F0F6F9] antialiased">
      {/* Desktop Mode Switcher Banner */}
      <div className="hidden lg:flex items-center justify-between px-6 py-2 bg-[#123B4A] text-white text-xs select-none shadow-sm">
        <div className="flex items-center gap-2">
          <span className="font-bold tracking-tight">ElderCare OS</span>
          <span className="opacity-80">• Multi-Tenant Healthcare SaaS</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsMobileFrameView(true)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${isMobileFrameView ? "bg-white text-[#123B4A]" : "text-white/80 hover:text-white"
              }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>Mobile Preview</span>
          </button>

          <button
            type="button"
            onClick={() => setIsMobileFrameView(false)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${!isMobileFrameView ? "bg-white text-[#123B4A]" : "text-white/80 hover:text-white"
              }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            <span>Desktop / Tablet</span>
          </button>
        </div>
      </div>

      {isMobileFrameView ? (
        <div className="w-full min-h-screen max-w-md mx-auto bg-white shadow-2xl border-x border-[#DCE4EA] dark:border-[#1F3946] dark:bg-[#0B1820] relative">
          <MobileHeader onOpenDrawer={() => setIsDrawerOpen(true)} />
          {isOffline && (
            <div role="alert" className="bg-[#DC3545] text-white text-[11px] font-bold px-4 py-2 flex items-center gap-2">
              <WifiOff className="h-3.5 w-3.5 shrink-0" />
              <span>Offline connection lost. Draft changes are NOT saved to the server.</span>
            </div>
          )}
          <main className="pb-24 pt-4 px-4 sm:px-5">{children}</main>
          <MobileBottomNav
            onOpenQuickAction={() => setIsQuickActionOpen(true)}
            onOpenDrawer={() => setIsDrawerOpen(true)}
          />
          <MobileDrawer isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />
          <QuickActionSheet isOpen={isQuickActionOpen} onClose={() => setIsQuickActionOpen(false)} />
        </div>
      ) : (
        <div className="flex min-h-screen">
          <Sidebar
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={() => setIsSidebarCollapsed((p) => !p)}
          />
          <div className="flex-1 min-w-0 flex flex-col">
            <MobileHeader onOpenDrawer={() => setIsDrawerOpen(true)} />
            {isOffline && (
              <div role="alert" className="bg-[#DC3545] text-white text-xs font-bold px-4 py-2 flex items-center gap-2">
                <WifiOff className="h-4 w-4 shrink-0" />
                <span>You are offline. Live mutations require connectivity; do not rely on unconfirmed saves.</span>
              </div>
            )}
            <main className="flex-1 max-w-5xl w-full mx-auto pb-24 lg:pb-10 pt-5 px-4 sm:px-6">{children}</main>
            <MobileBottomNav
              fullWidthMode={true}
              onOpenQuickAction={() => setIsQuickActionOpen(true)}
              onOpenDrawer={() => setIsDrawerOpen(true)}
            />
            <MobileDrawer isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />
            <QuickActionSheet isOpen={isQuickActionOpen} onClose={() => setIsQuickActionOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
