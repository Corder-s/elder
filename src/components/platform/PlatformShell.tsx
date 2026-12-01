"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Building2,
  ClipboardCheck,
  CreditCard,
  FileText,
  Layers,
  LayoutDashboard,
  LogOut,
  Receipt,
  ScrollText,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { LogoutConfirmModal } from "@/components/layout/LogoutConfirmModal";
import { AnimatedPage } from "@/components/motion/MotionPrimitives";

const NAV_LINKS = [
  { href: "/platform/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/platform/applications", label: "NGO Applications", icon: ClipboardCheck },
  { href: "/platform/organizations", label: "Organizations", icon: Building2 },
  { href: "/platform/subscriptions", label: "Subscriptions", icon: CreditCard },
  { href: "/platform/plans", label: "Plans", icon: Layers },
  { href: "/platform/payments", label: "Payments", icon: Receipt },
  { href: "/platform/invoices", label: "Invoices", icon: FileText },
  { href: "/platform/usage", label: "AI & Usage", icon: BarChart3 },
  { href: "/platform/audit-logs", label: "Audit Logs", icon: ScrollText },
  { href: "/platform/settings", label: "Settings", icon: Settings },
];

export function PlatformShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [logoutOpen, setLogoutOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#081A23] text-[#EBF9FA]">
      <header className="sticky top-0 z-20 border-b border-[#173B4B] bg-[#0E2530]/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-cta shadow-floating shrink-0">
                <ShieldCheck className="h-5 w-5 text-white" />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg font-black tracking-tight text-white truncate">{title}</h1>
                <p className="text-xs text-[#8EB7C2] truncate">{subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline-flex px-3 py-1 rounded-full bg-[#123341] border border-[#10BDB9]/30 text-[11px] font-bold text-[#10BDB9]">
                Platform Owner • MFA
              </span>
              <button
                type="button"
                onClick={() => setLogoutOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#123341] hover:bg-[#EF5350]/20 text-xs font-bold text-[#FF8A80] border border-[#173B4B] transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Log Out</span>
              </button>
            </div>
          </div>

          <nav className="flex gap-1.5 overflow-x-auto pb-1">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all ${
                    active
                      ? "bg-teal-cta text-white shadow-soft"
                      : "bg-[#123341] text-[#8EB7C2] border border-[#173B4B] hover:text-white hover:border-[#10BDB9]/40"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        <AnimatedPage>{children}</AnimatedPage>
      </main>

      <LogoutConfirmModal isOpen={logoutOpen} onClose={() => setLogoutOpen(false)} />
    </div>
  );
}
