"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  BarChart3,
  CheckSquare,
  Grid,
  Heart,
  Home,
  Pill,
  Plus,
  Stethoscope,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { MOTION_EASING, triggerHaptic } from "@/lib/motion";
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
        return { label: "Health", href: "/medical-records", icon: Stethoscope };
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
        return { label: "Care", href: "/tasks", icon: CheckSquare };
    }
  };

  const secondItem = getSecondItem(currentRole);
  const fourthItem = getFourthItem(currentRole);

  const SecondIcon = secondItem.icon;
  const FourthIcon = fourthItem.icon;

  const isHomeActive = pathname === "/";
  const isSecondActive = pathname.startsWith(secondItem.href);
  const isFourthActive = pathname.startsWith(fourthItem.href);

  const navItems = [
    { label: "Home", href: "/", icon: Home, active: isHomeActive },
    { label: secondItem.label, href: secondItem.href, icon: SecondIcon, active: isSecondActive },
  ];

  return (
    <nav
      aria-label="Primary bottom navigation"
      className={`fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-[#CBEAEC] shadow-soft dark:bg-[#0E2530]/95 dark:border-[#173B4B] select-none ${
        fullWidthMode ? "lg:hidden max-w-4xl mx-auto" : "max-w-md mx-auto"
      }`}
    >
      <div className="flex h-full items-center justify-around px-2 relative">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => triggerHaptic(6)}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-w-[54px] min-h-[44px] px-2.5 py-1 rounded-2xl transition-colors ${
                item.active
                  ? "text-[#008C95] font-extrabold dark:text-[#10BDB9]"
                  : "text-[#4F6B7A] hover:text-[#008C95] dark:text-[#8EB7C2]"
              }`}
            >
              {item.active && (
                <motion.span
                  layoutId="mobile-nav-pill"
                  transition={MOTION_EASING.springTab}
                  className="absolute inset-0 rounded-2xl bg-[#DDF7F8] dark:bg-[#123341] -z-10"
                />
              )}
              <Icon className={`h-5 w-5 ${item.active ? "stroke-[2.5]" : ""}`} />
              <span className="text-[10px]">{item.label}</span>
            </Link>
          );
        })}

        <div className="relative -top-4">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              triggerHaptic(10);
              onOpenQuickAction();
            }}
            className="flex h-13 w-13 items-center justify-center rounded-full bg-teal-cta text-white shadow-floating border-4 border-white dark:border-[#0E2530]"
            aria-label="Open quick actions"
          >
            <Plus className="h-6 w-6 stroke-[2.5]" />
          </motion.button>
        </div>

        <Link
          href={fourthItem.href}
          onClick={() => triggerHaptic(6)}
          className={`relative flex flex-col items-center justify-center gap-0.5 min-w-[54px] min-h-[44px] px-2.5 py-1 rounded-2xl transition-colors ${
            isFourthActive
              ? "text-[#008C95] font-extrabold dark:text-[#10BDB9]"
              : "text-[#4F6B7A] hover:text-[#008C95] dark:text-[#8EB7C2]"
          }`}
        >
          {isFourthActive && (
            <motion.span
              layoutId="mobile-nav-pill"
              transition={MOTION_EASING.springTab}
              className="absolute inset-0 rounded-2xl bg-[#DDF7F8] dark:bg-[#123341] -z-10"
            />
          )}
          <FourthIcon className={`h-5 w-5 ${isFourthActive ? "stroke-[2.5]" : ""}`} />
          <span className="text-[10px]">{fourthItem.label}</span>
        </Link>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onOpenDrawer();
          }}
          aria-label="Open all modules menu"
          className="flex flex-col items-center justify-center gap-0.5 min-w-[54px] min-h-[44px] text-[#4F6B7A] hover:text-[#008C95] dark:text-[#8EB7C2] transition-colors"
        >
          <Grid className="h-5 w-5" />
          <span className="text-[10px]">More</span>
        </button>
      </div>
    </nav>
  );
}
