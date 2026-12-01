"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Ambulance,
  BedDouble,
  CalendarDays,
  ChevronRight,
  ClipboardCheck,
  IndianRupee,
  UserPlus,
  Users,
} from "lucide-react";
import { AnimatedCard, AnimatedCounter } from "@/components/motion/MotionPrimitives";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";

export function AdministratorDashboard() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setDashboard(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <DashboardSkeleton />;

  const stats = dashboard?.stats || {};
  const setupIncomplete = dashboard?.organization && dashboard.organization.setup_completed === false;

  return (
    <div className="space-y-4">
      {setupIncomplete && (
        <Link href="/setup" className="block">
          <AnimatedCard hoverLift className="p-4 bg-[#DDF7F8] dark:bg-[#123341] border-[#10BDB9]/50">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-black text-[#006C78] dark:text-[#10BDB9]">
                  Complete NGO Workspace Setup
                </p>
                <p className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">
                  Configure branches, rooms, departments, staff invitations &amp; residents.
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" />
            </div>
          </AnimatedCard>
        </Link>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
            Welcome, {user?.displayName || "Administrator"}
          </h2>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] mt-0.5">
            {dashboard?.organization?.name || "NGO Workspace"} • Live Operations Overview
          </p>
        </div>
        <span className="text-[10px] font-extrabold text-[#006C78] dark:text-[#10BDB9] uppercase tracking-wider bg-[#DDF7F8] dark:bg-[#123341] px-3 py-1 rounded-full">
          NGO Admin
        </span>
      </div>

      {/* Live Animated KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Link href="/residents" className="block">
          <AnimatedCard index={0} hoverLift className="p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="h-8 w-8 rounded-xl bg-[#DDF7F8] dark:bg-[#123341] text-[#008C95] dark:text-[#10BDB9] flex items-center justify-center">
                <Users className="h-4 w-4" />
              </div>
              <span className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                <AnimatedCounter value={Number(stats.activeResidents ?? 0)} />
              </span>
            </div>
            <span className="text-xs font-extrabold text-[#102B3B] dark:text-[#EBF9FA] block">
              Active Residents
            </span>
            <span className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">
              {stats.hospitalizedResidents ?? 0} hospitalized
            </span>
          </AnimatedCard>
        </Link>

        <Link href="/admissions" className="block">
          <AnimatedCard index={1} hoverLift className="p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="h-8 w-8 rounded-xl bg-[#4DBD75]/15 text-[#4DBD75] flex items-center justify-center">
                <UserPlus className="h-4 w-4" />
              </div>
              <span className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                <AnimatedCounter value={Number(stats.pendingAdmissions ?? 0)} />
              </span>
            </div>
            <span className="text-xs font-extrabold text-[#102B3B] dark:text-[#EBF9FA] block">
              Pending Admissions
            </span>
            <span className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">Awaiting intake approval</span>
          </AnimatedCard>
        </Link>

        <Link href="/rescue-cases" className="block">
          <AnimatedCard index={2} hoverLift className="p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="h-8 w-8 rounded-xl bg-[#FFB52E]/20 text-[#9B6300] dark:text-[#FFB52E] flex items-center justify-center">
                <Ambulance className="h-4 w-4" />
              </div>
              <span className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                <AnimatedCounter value={Number(stats.rescueCases ?? 0)} />
              </span>
            </div>
            <span className="text-xs font-extrabold text-[#102B3B] dark:text-[#EBF9FA] block">
              Active Rescues
            </span>
            <span className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">Open field cases</span>
          </AnimatedCard>
        </Link>

        <Link href="/facilities" className="block">
          <AnimatedCard index={3} hoverLift className="p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="h-8 w-8 rounded-xl bg-[#DDF7F8] dark:bg-[#123341] text-[#008C95] dark:text-[#10BDB9] flex items-center justify-center">
                <BedDouble className="h-4 w-4" />
              </div>
              <span className="text-xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                {stats.availableBeds ?? 0}/{stats.totalBeds ?? 0}
              </span>
            </div>
            <span className="text-xs font-extrabold text-[#102B3B] dark:text-[#EBF9FA] block">
              Available Beds
            </span>
            <span className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">
              {stats.occupiedBeds ?? 0} occupied
            </span>
          </AnimatedCard>
        </Link>

        <Link href="/staff" className="block">
          <AnimatedCard index={4} hoverLift className="p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="h-8 w-8 rounded-xl bg-[#DDF7F8] dark:bg-[#123341] text-[#006C78] dark:text-[#10BDB9] flex items-center justify-center">
                <Users className="h-4 w-4" />
              </div>
              <span className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                <AnimatedCounter value={Number(stats.employeeCount ?? 0)} />
              </span>
            </div>
            <span className="text-xs font-extrabold text-[#102B3B] dark:text-[#EBF9FA] block">
              Employees &amp; Staff
            </span>
            <span className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">Active members</span>
          </AnimatedCard>
        </Link>

        <Link href="/tasks" className="block">
          <AnimatedCard index={5} hoverLift className="p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="h-8 w-8 rounded-xl bg-[#DDF7F8] dark:bg-[#123341] text-[#008C95] dark:text-[#10BDB9] flex items-center justify-center">
                <ClipboardCheck className="h-4 w-4" />
              </div>
              <span className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                <AnimatedCounter value={Number(stats.pendingTasks ?? 0)} />
              </span>
            </div>
            <span className="text-xs font-extrabold text-[#102B3B] dark:text-[#EBF9FA] block">
              Pending Tasks
            </span>
            <span className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">Care &amp; follow-ups</span>
          </AnimatedCard>
        </Link>
      </div>

      {dashboard?.finance && (
        <Link href="/finance" className="block">
          <AnimatedCard index={6} hoverLift className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-extrabold text-[#102B3B] dark:text-[#EBF9FA] flex items-center gap-1.5">
                <IndianRupee className="h-4 w-4 text-[#4DBD75]" /> Finance Overview
              </span>
              <span className="font-bold text-[#4F6B7A] dark:text-[#8EB7C2]">
                Donations ₹{Number(dashboard.finance.total_donations || 0).toLocaleString("en-IN")} • Expenses ₹
                {Number(dashboard.finance.approved_expenses || 0).toLocaleString("en-IN")}
              </span>
            </div>
          </AnimatedCard>
        </Link>
      )}

      {(dashboard?.clinicalAlerts || []).length > 0 && (
        <AnimatedCard className="p-4 bg-[#EF5350]/10 dark:bg-[#EF5350]/15 border-[#EF5350]/35 space-y-2 text-xs">
          <p className="font-black text-[#C62828] dark:text-[#FF8A80] flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4" /> Clinical Escalations ({dashboard.clinicalAlerts.length})
          </p>
          {dashboard.clinicalAlerts.slice(0, 3).map((al: any) => (
            <div key={al.id} className="p-3 rounded-2xl bg-white dark:bg-[#0E2530] text-[#102B3B] dark:text-[#EBF9FA]">
              <p className="font-bold">{al.title}</p>
              <p className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">{al.description}</p>
            </div>
          ))}
        </AnimatedCard>
      )}

      <AnimatedCard index={7} className="p-4 space-y-2.5 text-xs">
        <p className="font-black text-[#102B3B] dark:text-[#EBF9FA] flex items-center gap-1.5">
          <CalendarDays className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" /> Upcoming Events &amp; Recent Activity
        </p>
        {(dashboard?.upcomingEvents || []).length === 0 && (dashboard?.recentActivity || []).length === 0 ? (
          <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">No recent activity recorded yet.</p>
        ) : (
          <div className="space-y-1.5">
            {(dashboard?.upcomingEvents || []).slice(0, 3).map((ev: any) => (
              <div key={ev.id} className="p-2.5 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] flex justify-between">
                <span className="font-bold">{ev.title}</span>
                <span className="text-[#4F6B7A] dark:text-[#8EB7C2]">{new Date(ev.event_date).toLocaleDateString()}</span>
              </div>
            ))}
            {(dashboard?.recentActivity || []).slice(0, 4).map((act: any) => (
              <div key={act.id} className="p-2.5 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] flex justify-between text-[11px]">
                <span className="font-semibold text-[#102B3B] dark:text-[#EBF9FA]">
                  {act.action.replace(/_/g, " ")} ({act.entity_name})
                </span>
                <span className="text-[#4F6B7A] dark:text-[#8EB7C2]">{new Date(act.created_at).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        )}
      </AnimatedCard>
    </div>
  );
}
