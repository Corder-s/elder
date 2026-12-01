"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Users,
  Plus,
  CheckSquare,
  Grid,
  Heart,
  Stethoscope,
  BarChart3,
  Pill,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { RoleType } from "@/types";

interface MobileBottomNavProps {
  onOpenQuickAction: () => void;
  onOpenDrawer: () => void;
  fullWidthMode?: boolean;
}

export function MobileBottomNav({
  onOpenQuickAction,
  onOpenDrawer,
  fullWidthMode = false,
}: MobileBottomNavProps) {
  const pathname = usePathname();
  const { currentRole } = useAuth();

  const getSecondItem = (role: RoleType) => {
    switch (role) {
      case "family_guardian":
        return { label: "Loved One", href: "/residents", icon: Heart };
      case "doctor":
        return { label: "Medical", href: "/medical-records", icon: Stethoscope };
      case "nurse":
        return { label: "Medicines", href: "/medicines", icon: Pill };
      case "accountant":
        return { label: "Finance", href: "/finance", icon: Users };
      default:
        return { label: "Residents", href: "/residents", icon: Users };
    }
  };

  const getFourthItem = (role: RoleType) => {
    switch (role) {
      case "super_admin":
      case "accountant":
        return { label: "Reports", href: "/reports", icon: BarChart3 };
      case "family_guardian":
        return { label: "Visits", href: "/visitors", icon: Users };
      default:
        return { label: "Tasks", href: "/tasks", icon: CheckSquare };
    }
  };

  const secondItem = getSecondItem(currentRole);
  const fourthItem = getFourthItem(currentRole);

  const SecondIcon = secondItem.icon;
  const FourthIcon = fourthItem.icon;

  const isHomeActive = pathname === "/";
  const isSecondActive = pathname.startsWith(secondItem.href);
  const isFourthActive = pathname.startsWith(fourthItem.href);

  return (
    <nav
      aria-label="Primary bottom navigation"
      className={`fixed bottom-0 left-0 right-0 z-40 h-16 bg-white border-t border-[#DCE4EA] shadow-lg dark:bg-[#12232D] dark:border-[#1F3946] select-none ${
        fullWidthMode ? "lg:hidden max-w-4xl mx-auto" : "max-w-md mx-auto"
      }`}
    >
      <div className="flex h-full items-center justify-around px-2 relative">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[48px] min-h-[44px] transition-colors ${
            isHomeActive
              ? "text-[#123B4A] font-bold dark:text-[#22B8AD]"
              : "text-[#516472] hover:text-[#168C83] dark:text-[#9BB4C2]"
          }`}
        >
          <Home className={`h-5 w-5 ${isHomeActive ? "stroke-[2.5]" : ""}`} />
          <span className="text-[10px]">Home</span>
        </Link>

        <Link
          href={secondItem.href}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[48px] min-h-[44px] transition-colors ${
            isSecondActive
              ? "text-[#123B4A] font-bold dark:text-[#22B8AD]"
              : "text-[#516472] hover:text-[#168C83] dark:text-[#9BB4C2]"
          }`}
        >
          <SecondIcon className={`h-5 w-5 ${isSecondActive ? "stroke-[2.5]" : ""}`} />
          <span className="text-[10px]">{secondItem.label}</span>
        </Link>

        <div className="relative -top-4">
          <button
            type="button"
            onClick={onOpenQuickAction}
            className="flex h-13 w-13 items-center justify-center rounded-full bg-[#168C83] hover:bg-[#123B4A] text-white shadow-floating border-4 border-white dark:border-[#12232D] active:scale-95 transition-all"
            aria-label="Open quick actions"
          >
            <Plus className="h-6 w-6 stroke-[2.5]" />
          </button>
        </div>

        <Link
          href={fourthItem.href}
          className={`flex flex-col items-center justify-center gap-0.5 min-w-[48px] min-h-[44px] transition-colors ${
            isFourthActive
              ? "text-[#123B4A] font-bold dark:text-[#22B8AD]"
              : "text-[#516472] hover:text-[#168C83] dark:text-[#9BB4C2]"
          }`}
        >
          <FourthIcon className={`h-5 w-5 ${isFourthActive ? "stroke-[2.5]" : ""}`} />
          <span className="text-[10px]">{fourthItem.label}</span>
        </Link>

        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Open all modules menu"
          className="flex flex-col items-center justify-center gap-0.5 min-w-[48px] min-h-[44px] text-[#516472] hover:text-[#168C83] dark:text-[#9BB4C2] transition-colors"
        >
          <Grid className="h-5 w-5" />
          <span className="text-[10px]">More</span>
        </button>
      </div>
    </nav>
  );
}
