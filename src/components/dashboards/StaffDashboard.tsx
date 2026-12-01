"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Ambulance, BedDouble, BookOpen, ClipboardCheck, UserCheck } from "lucide-react";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnimatedCard, AnimatedCounter } from "@/components/motion/MotionPrimitives";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";

export function StaffDashboard() {
  const { user, activeOrgName } = useAuth();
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
  const tasks = dashboard?.pendingTasksList || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
            {user?.displayName || "Operations Staff"}
          </h2>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] mt-0.5">
            {activeOrgName || "Operations"} • Daily Duties &amp; Logistics
          </p>
        </div>
        <span className="text-[10px] font-extrabold text-[#006C78] dark:text-[#10BDB9] uppercase tracking-wider bg-[#DDF7F8] dark:bg-[#123341] px-3 py-1 rounded-full">
          Staff
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/admissions" className="block">
          <AnimatedCard index={0} hoverLift className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-[#4F6B7A] dark:text-[#8EB7C2] block">
                Pending Admissions
              </span>
              <span className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                <AnimatedCounter value={Number(stats.pendingAdmissions ?? 0)} />
              </span>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-[#DDF7F8] dark:bg-[#123341] text-[#008C95] dark:text-[#10BDB9] flex items-center justify-center">
              <UserCheck className="h-5 w-5" />
            </div>
          </AnimatedCard>
        </Link>

        <Link href="/rescue-cases" className="block">
          <AnimatedCard index={1} hoverLift className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-[#4F6B7A] dark:text-[#8EB7C2] block">
                Open Rescues
              </span>
              <span className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                <AnimatedCounter value={Number(stats.rescueCases ?? 0)} />
              </span>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-[#FFB52E]/20 text-[#FFB52E] flex items-center justify-center">
              <Ambulance className="h-5 w-5" />
            </div>
          </AnimatedCard>
        </Link>

        <Link href="/facilities" className="block">
          <AnimatedCard index={2} hoverLift className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-[#4F6B7A] dark:text-[#8EB7C2] block">
                Available Beds
              </span>
              <span className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                <AnimatedCounter value={Number(stats.availableBeds ?? 0)} />
              </span>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-[#DDF7F8] dark:bg-[#123341] text-[#006C78] dark:text-[#10BDB9] flex items-center justify-center">
              <BedDouble className="h-5 w-5" />
            </div>
          </AnimatedCard>
        </Link>

        <Link href="/diary" className="block">
          <AnimatedCard index={3} hoverLift className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-[#4F6B7A] dark:text-[#8EB7C2] block">
                Daily Diary
              </span>
              <span className="text-xs font-extrabold text-[#4DBD75]">Log Meals / Shift →</span>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-[#4DBD75]/15 text-[#4DBD75] flex items-center justify-center">
              <BookOpen className="h-5 w-5" />
            </div>
          </AnimatedCard>
        </Link>
      </div>

      <AnimatedCard index={4}>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-xs font-extrabold text-[#4F6B7A] dark:text-[#8EB7C2] uppercase tracking-wider flex items-center gap-1.5">
              <ClipboardCheck className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" /> Assigned Tasks
            </CardTitle>
            <Link href="/tasks" className="text-xs font-extrabold text-[#008C95] dark:text-[#10BDB9]">
              All Tasks
            </Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {tasks.length === 0 ? (
            <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">No pending tasks assigned.</p>
          ) : (
            tasks.map((t: any) => (
              <div
                key={t.id}
                className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] border border-[#CBEAEC] dark:border-[#173B4B] flex items-center justify-between"
              >
                <div>
                  <span className="font-extrabold text-[#102B3B] dark:text-[#EBF9FA] block">{t.title}</span>
                  <span className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2] uppercase">
                    {t.priority} • {t.task_category || "general"}
                  </span>
                </div>
                <span className="text-[10px] font-bold text-[#9B6300] dark:text-[#FFD27D] bg-[#FFB52E]/20 px-2.5 py-0.5 rounded-full uppercase">
                  {t.status}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </AnimatedCard>
    </div>
  );
}
