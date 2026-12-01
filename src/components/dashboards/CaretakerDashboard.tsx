"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, BookOpen, ClipboardCheck, HeartPulse, Pill } from "lucide-react";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnimatedCard, AnimatedCounter } from "@/components/motion/MotionPrimitives";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";

export function CaretakerDashboard() {
  const { user, activeOrgName } = useAuth();
  const [dashboard, setDashboard] = useState<any>(null);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/dashboard", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/medicines?scheduleStatus=pending", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([d, med]) => {
        setDashboard(d);
        setSchedules(med?.schedules || []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <DashboardSkeleton />;

  const stats = dashboard?.stats || {};

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
            {user?.displayName || "Nurse / Caretaker"}
          </h2>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] mt-0.5">
            {activeOrgName || "Nursing Care"} • Daily Care &amp; Vitals
          </p>
        </div>
        <span className="text-[10px] font-extrabold text-[#006C78] dark:text-[#10BDB9] uppercase tracking-wider bg-[#DDF7F8] dark:bg-[#123341] px-3 py-1 rounded-full">
          Nurse
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/residents" className="block">
          <AnimatedCard index={0} hoverLift className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-[#4F6B7A] dark:text-[#8EB7C2] block">
                Assigned Residents
              </span>
              <span className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                <AnimatedCounter value={Number(stats.activeResidents ?? 0)} />
              </span>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-[#4DBD75]/15 text-[#4DBD75] flex items-center justify-center">
              <HeartPulse className="h-5 w-5" />
            </div>
          </AnimatedCard>
        </Link>

        <Link href="/medicines" className="block">
          <AnimatedCard index={1} hoverLift className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-[#4F6B7A] dark:text-[#8EB7C2] block">
                Pending Medicines
              </span>
              <span className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                <AnimatedCounter value={Number(stats.pendingMedications ?? 0)} />
              </span>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-[#EF5350]/15 text-[#EF5350] flex items-center justify-center">
              <Pill className="h-5 w-5" />
            </div>
          </AnimatedCard>
        </Link>

        <Link href="/tasks" className="block">
          <AnimatedCard index={2} hoverLift className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-[#4F6B7A] dark:text-[#8EB7C2] block">
                Open Care Tasks
              </span>
              <span className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                <AnimatedCounter value={Number(stats.pendingTasks ?? 0)} />
              </span>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-[#FFB52E]/20 text-[#FFB52E] flex items-center justify-center">
              <ClipboardCheck className="h-5 w-5" />
            </div>
          </AnimatedCard>
        </Link>

        <Link href="/diary" className="block">
          <AnimatedCard index={3} hoverLift className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-[#4F6B7A] dark:text-[#8EB7C2] block">
                Shift Handover
              </span>
              <span className="text-sm font-black text-[#008C95] dark:text-[#10BDB9]">Open Diary →</span>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-[#DDF7F8] dark:bg-[#123341] text-[#008C95] dark:text-[#10BDB9] flex items-center justify-center">
              <BookOpen className="h-5 w-5" />
            </div>
          </AnimatedCard>
        </Link>
      </div>

      <AnimatedCard index={4}>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-xs font-extrabold text-[#4F6B7A] dark:text-[#8EB7C2] uppercase tracking-wider">
              Due Medication Schedules
            </CardTitle>
            <Link href="/medicines" className="text-xs font-extrabold text-[#008C95] dark:text-[#10BDB9]">
              View All
            </Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {schedules.length === 0 ? (
            <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">All scheduled doses are up to date.</p>
          ) : (
            schedules.slice(0, 6).map((s) => (
              <Link
                key={s.id}
                href={`/residents/${s.resident_id}`}
                className="flex items-center justify-between p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] border border-[#CBEAEC] dark:border-[#173B4B]"
              >
                <div>
                  <p className="font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
                    {s.resident_name} — {s.medicine_name} ({s.dosage})
                  </p>
                  <p className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">
                    {new Date(s.scheduled_for).toLocaleString()}
                  </p>
                </div>
                <AlertCircle className="h-4 w-4 text-[#FFB52E]" />
              </Link>
            ))
          )}
        </CardContent>
      </AnimatedCard>
    </div>
  );
}
