"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Ambulance,
  UserCheck,
  Stethoscope,
  Pill,
  ClipboardCheck,
  UserPlus,
  Briefcase,
  BedDouble,
  CalendarDays,
  BookOpen,
  FolderLock,
  IndianRupee,
  CheckSquare,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  FileCheck2,
  Building2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/brand/Logo";

interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
  requiredAnyPermissions?: string[];
}

const NAV_MODULES: NavItem[] = [
  { title: "Overview", href: "/", icon: LayoutDashboard },
  { title: "Residents", href: "/residents", icon: Users, requiredAnyPermissions: ["resident:read", "family:resident:view_own"] },
  { title: "Rescue Cases", href: "/rescue-cases", icon: Ambulance, requiredAnyPermissions: ["rescue:read"] },
  { title: "Admissions", href: "/admissions", icon: UserCheck, requiredAnyPermissions: ["resident:create"] },
  { title: "Medical Records", href: "/medical-records", icon: Stethoscope, requiredAnyPermissions: ["medical:record:read", "medical:vitals:read"] },
  { title: "Medicines", href: "/medicines", icon: Pill, requiredAnyPermissions: ["medical:prescription:read", "medical:schedule:administer"] },
  { title: "Attendance", href: "/attendance", icon: ClipboardCheck, requiredAnyPermissions: ["attendance:read"] },
  { title: "Visitors", href: "/visitors", icon: UserPlus, requiredAnyPermissions: ["visitor:read", "visitor:log"] },
  { title: "Staff & Roles", href: "/staff", icon: Briefcase, requiredAnyPermissions: ["org:member:update", "org:member:invite", "org:member:read"] },
  { title: "Rooms & Beds", href: "/facilities", icon: BedDouble, requiredAnyPermissions: ["facility:read"] },
  { title: "Events", href: "/events", icon: CalendarDays, requiredAnyPermissions: ["event:read"] },
  { title: "Daily Diary", href: "/diary", icon: BookOpen, requiredAnyPermissions: ["diary:read"] },
  { title: "Documents Vault", href: "/documents", icon: FolderLock, requiredAnyPermissions: ["document:read", "family:resident:view_own"] },
  { title: "AI Review Center", href: "/documents/intelligence", icon: Sparkles, requiredAnyPermissions: ["document:extraction:read", "document:process"] },
  { title: "Digital Forms", href: "/forms", icon: FileCheck2, requiredAnyPermissions: ["form:read"] },
  { title: "AI Assistant", href: "/ai-assistant", icon: Sparkles, requiredAnyPermissions: ["resident:read", "family:resident:view_own", "task:read"] },
  { title: "Finance & Ledger", href: "/finance", icon: IndianRupee, requiredAnyPermissions: ["finance:donation:read", "finance:expense:read"] },
  { title: "Tasks & Alerts", href: "/tasks", icon: CheckSquare, requiredAnyPermissions: ["task:read"] },
  { title: "Reports", href: "/reports", icon: BarChart3, requiredAnyPermissions: ["report:read", "finance:report:generate"] },
  { title: "Workspace Setup", href: "/setup", icon: Building2, requiredAnyPermissions: ["org:settings:update"] },
  { title: "Settings", href: "/settings", icon: Settings },
];

interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export function Sidebar({ isCollapsed, onToggleCollapse }: SidebarProps) {
  const pathname = usePathname();
  const { hasPermission } = useAuth();

  const visible = NAV_MODULES.filter((item) => {
    if (!item.requiredAnyPermissions || item.requiredAnyPermissions.length === 0) return true;
    return item.requiredAnyPermissions.some((p) => hasPermission(p));
  });

  return (
    <aside
      aria-label="Desktop workspace navigation"
      className={cn(
        "hidden lg:flex flex-col border-r border-[#DCE4EA] bg-white dark:border-[#1F3946] dark:bg-[#12232D] shrink-0 transition-all select-none",
        isCollapsed ? "w-20" : "w-64"
      )}
    >
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#DCE4EA] dark:border-[#1F3946]">
        {!isCollapsed && <Logo size="sm" showText={true} />}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="p-2 rounded-xl hover:bg-[#F5F7FA] dark:hover:bg-[#17303C] text-[#516472] dark:text-[#9BB4C2]"
        >
          {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {visible.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              title={isCollapsed ? item.title : undefined}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors",
                active
                  ? "bg-[#E6F4F3] text-[#123B4A] font-bold dark:bg-[#17303C] dark:text-[#89C9C3]"
                  : "text-[#516472] hover:bg-[#F5F7FA] hover:text-[#172B3A] dark:text-[#9BB4C2] dark:hover:bg-[#17303C]/60"
              )}
            >
              <Icon className={cn("h-4 w-4 shrink-0", active ? "text-[#168C83]" : "")} />
              {!isCollapsed && <span className="truncate">{item.title}</span>}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
