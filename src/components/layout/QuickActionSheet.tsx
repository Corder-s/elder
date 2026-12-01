"use client";

import React from "react";
import Link from "next/link";
import {
  Ambulance,
  Calendar,
  CheckSquare,
  ClipboardCheck,
  HeartHandshake,
  IndianRupee,
  Pill,
  ScanLine,
  Sparkles,
  Stethoscope,
  Upload,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { AnimatedBottomSheet } from "@/components/motion/MotionPrimitives";
import { useAuth } from "@/context/AuthContext";
import { RoleType } from "@/types";

interface QuickActionSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

export function QuickActionSheet({ isOpen, onClose }: QuickActionSheetProps) {
  const { currentRole } = useAuth();

  const getRoleActions = (role: RoleType) => {
    switch (role) {
      case "super_admin":
        return [
          { label: "Platform Console", href: "/platform/dashboard", icon: CheckSquare, color: "bg-[#DDF7F8] text-[#008C95]" },
          { label: "NGO Organizations", href: "/platform/organizations", icon: UserPlus, color: "bg-[#4DBD75]/15 text-[#227D44]" },
          { label: "Applications", href: "/platform/applications", icon: UserCheck, color: "bg-[#FFB52E]/20 text-[#9B6300]" },
          { label: "Platform Settings", href: "/platform/settings", icon: ClipboardCheck, color: "bg-[#DDF7F8] text-[#006C78]" },
        ];
      case "doctor":
        return [
          { label: "Record Vitals", href: "/medical-records", icon: Stethoscope, color: "bg-[#DDF7F8] text-[#008C95]" },
          { label: "Verify Prescription", href: "/medicines", icon: Pill, color: "bg-[#4DBD75]/15 text-[#227D44]" },
          { label: "Schedule Checkup", href: "/events", icon: Calendar, color: "bg-[#FFB52E]/20 text-[#9B6300]" },
          { label: "Medical Report", href: "/reports", icon: ClipboardCheck, color: "bg-[#DDF7F8] text-[#006C78]" },
        ];
      case "nurse":
        return [
          { label: "Record Medicine", href: "/medicines", icon: Pill, color: "bg-[#DDF7F8] text-[#008C95]" },
          { label: "Mark Attendance", href: "/attendance", icon: ClipboardCheck, color: "bg-[#4DBD75]/15 text-[#227D44]" },
          { label: "Log Vitals", href: "/medical-records", icon: Stethoscope, color: "bg-[#DDF7F8] text-[#006C78]" },
          { label: "Daily Diary", href: "/diary", icon: CheckSquare, color: "bg-[#FFB52E]/20 text-[#9B6300]" },
        ];
      case "accountant":
        return [
          { label: "Add Donation", href: "/finance", icon: IndianRupee, color: "bg-[#4DBD75]/15 text-[#227D44]" },
          { label: "Record Expense", href: "/finance", icon: ClipboardCheck, color: "bg-[#EF5350]/15 text-[#EF5350]" },
          { label: "Generate Receipt", href: "/finance", icon: UserCheck, color: "bg-[#DDF7F8] text-[#008C95]" },
          { label: "Financial Report", href: "/reports", icon: CheckSquare, color: "bg-[#DDF7F8] text-[#006C78]" },
        ];
      case "family_guardian":
        return [
          { label: "Book Visit Slot", href: "/visitors", icon: Calendar, color: "bg-[#DDF7F8] text-[#008C95]" },
          { label: "View Health Records", href: "/medical-records", icon: Stethoscope, color: "bg-[#4DBD75]/15 text-[#227D44]" },
          { label: "View Medicines", href: "/medicines", icon: Pill, color: "bg-[#DDF7F8] text-[#006C78]" },
          { label: "Resident Profile", href: "/residents", icon: HeartHandshake, color: "bg-[#FFB52E]/20 text-[#9B6300]" },
        ];
      case "ngo_admin":
      default:
        return [
          { label: "Add Resident", href: "/residents", icon: UserPlus, color: "bg-[#DDF7F8] text-[#008C95]" },
          { label: "New Rescue", href: "/rescue-cases", icon: Ambulance, color: "bg-[#EF5350]/15 text-[#EF5350]" },
          { label: "New Admission", href: "/admissions", icon: UserCheck, color: "bg-[#DDF7F8] text-[#006C78]" },
          { label: "Scan Document", href: "/documents?scan=1", icon: ScanLine, color: "bg-[#4DBD75]/15 text-[#227D44]" },
          { label: "AI Assistant", href: "/ai-assistant", icon: Sparkles, color: "bg-[#FFB52E]/20 text-[#9B6300]" },
          { label: "Upload Document", href: "/documents", icon: Upload, color: "bg-[#DDF7F8] text-[#102B3B]" },
        ];
    }
  };

  const actions = getRoleActions(currentRole);

  return (
    <AnimatedBottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Quick Actions"
      subtitle={`Authorized shortcuts for ${currentRole.replace("_", " ")}`}
    >
      <div className="grid grid-cols-2 gap-3">
        {actions.map((act) => {
          const Icon = act.icon;
          return (
            <Link
              key={act.label}
              href={act.href}
              onClick={onClose}
              className="p-3.5 rounded-2xl border border-[#CBEAEC] dark:border-[#173B4B] bg-[#F5FCFD] dark:bg-[#123341] hover:bg-white dark:hover:bg-[#173B4B] hover:border-[#008C95] flex flex-col items-center justify-center gap-2 transition-all shadow-card"
            >
              <div className={`h-11 w-11 rounded-2xl flex items-center justify-center ${act.color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <span className="text-xs font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
                {act.label}
              </span>
            </Link>
          );
        })}
      </div>
    </AnimatedBottomSheet>
  );
}
