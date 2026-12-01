"use client";

import React, { useEffect, useState } from "react";
import { MobileHeader } from "./MobileHeader";
import { MobileDrawer } from "./MobileDrawer";
import { MobileBottomNav } from "./MobileBottomNav";
import { QuickActionSheet } from "./QuickActionSheet";
import { Sidebar } from "./Sidebar";
import { AnimatedPage } from "@/components/motion/MotionPrimitives";
import { Monitor, Smartphone, WifiOff } from "lucide-react";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);
  const [isMobileFrameView, setIsMobileFrameView] = useState(false);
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
    <div className="min-h-screen bg-[#F5FCFD] dark:bg-[#081A23] text-[#102B3B] dark:text-[#EBF9FA] antialiased">
      {/* Desktop Layout Toggle Strip */}
      <div className="hidden lg:flex items-center justify-between px-6 py-1.5 bg-teal-cta text-white text-[11px] select-none shadow-sm">
        <div className="flex items-center gap-2">
          <span className="font-black tracking-tight">ElderCare OS</span>
          <span className="opacity-85">• Multi-Tenant Healthcare SaaS</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsMobileFrameView(false)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full font-bold transition-colors ${
              !isMobileFrameView ? "bg-white text-[#006C78]" : "text-white/85 hover:text-white"
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            <span>Desktop / Tablet</span>
          </button>
          <button
            type="button"
            onClick={() => setIsMobileFrameView(true)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full font-bold transition-colors ${
              isMobileFrameView ? "bg-white text-[#006C78]" : "text-white/85 hover:text-white"
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>Mobile Preview</span>
          </button>
        </div>
      </div>

      {isMobileFrameView ? (
        <div className="w-full min-h-screen max-w-md mx-auto bg-[#F5FCFD] dark:bg-[#081A23] shadow-2xl border-x border-[#CBEAEC] dark:border-[#173B4B] relative">
          <MobileHeader onOpenDrawer={() => setIsDrawerOpen(true)} />
          {isOffline && (
            <div role="alert" className="bg-[#EF5350] text-white text-[11px] font-bold px-4 py-2 flex items-center gap-2">
              <WifiOff className="h-3.5 w-3.5 shrink-0" />
              <span>Offline connection lost. Changes cannot be saved to the server.</span>
            </div>
          )}
          <main className="pb-24 pt-4 px-4 sm:px-5">
            <AnimatedPage>{children}</AnimatedPage>
          </main>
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
              <div role="alert" className="bg-[#EF5350] text-white text-xs font-bold px-4 py-2 flex items-center gap-2">
                <WifiOff className="h-4 w-4 shrink-0" />
                <span>You are offline. Live mutations require connectivity; do not rely on unconfirmed saves.</span>
              </div>
            )}
            <main className="flex-1 max-w-5xl w-full mx-auto pb-24 lg:pb-10 pt-4 px-4 sm:px-6">
              <AnimatedPage>{children}</AnimatedPage>
            </main>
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
