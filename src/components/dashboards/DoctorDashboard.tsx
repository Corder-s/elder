"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Calendar, ChevronRight, Pill, Stethoscope } from "lucide-react";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnimatedCard, AnimatedCounter } from "@/components/motion/MotionPrimitives";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";

export function DoctorDashboard() {
  const { user, activeOrgName } = useAuth();
  const [dashboard, setDashboard] = useState<any>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/dashboard", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/medical/records", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([d, rec]) => {
        setDashboard(d);
        setRecords(rec?.records || []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <DashboardSkeleton />;

  const stats = dashboard?.stats || {};
  const alerts = dashboard?.clinicalAlerts || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
            {user?.displayName || "Medical Officer"}
          </h2>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] mt-0.5">
            {activeOrgName || "Medical Care"} • Doctor Workspace
          </p>
        </div>
        <span className="text-[10px] font-extrabold text-[#006C78] dark:text-[#10BDB9] uppercase tracking-wider bg-[#DDF7F8] dark:bg-[#123341] px-3 py-1 rounded-full">
          Doctor
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/residents" className="block">
          <AnimatedCard index={0} hoverLift className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-[#4F6B7A] dark:text-[#8EB7C2] block">
                Active Residents
              </span>
              <span className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                <AnimatedCounter value={Number(stats.activeResidents ?? 0)} />
              </span>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-[#DDF7F8] dark:bg-[#123341] text-[#008C95] dark:text-[#10BDB9] flex items-center justify-center">
              <Stethoscope className="h-5 w-5" />
            </div>
          </AnimatedCard>
        </Link>

        <Link href="/medicines" className="block">
          <AnimatedCard index={1} hoverLift className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-[#4F6B7A] dark:text-[#8EB7C2] block">
                Pending Doses
              </span>
              <span className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                <AnimatedCounter value={Number(stats.pendingMedications ?? 0)} />
              </span>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-[#4DBD75]/15 text-[#4DBD75] flex items-center justify-center">
              <Pill className="h-5 w-5" />
            </div>
          </AnimatedCard>
        </Link>

        <Link href="/tasks" className="block">
          <AnimatedCard index={2} hoverLift className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-[#4F6B7A] dark:text-[#8EB7C2] block">
                Clinical Alerts
              </span>
              <span className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                <AnimatedCounter value={alerts.length} />
              </span>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-[#FFB52E]/20 text-[#FFB52E] flex items-center justify-center">
              <AlertCircle className="h-5 w-5" />
            </div>
          </AnimatedCard>
        </Link>

        <Link href="/medical-records" className="block">
          <AnimatedCard index={3} hoverLift className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-[#4F6B7A] dark:text-[#8EB7C2] block">
                Consultations
              </span>
              <span className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                <AnimatedCounter value={records.length} />
              </span>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-[#EF5350]/15 text-[#EF5350] flex items-center justify-center">
              <Calendar className="h-5 w-5" />
            </div>
          </AnimatedCard>
        </Link>
      </div>

      {alerts.length > 0 && (
        <AnimatedCard className="border-[#EF5350]/40 bg-[#EF5350]/10 dark:bg-[#EF5350]/15">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-extrabold text-[#C62828] dark:text-[#FF8A80] uppercase tracking-wider">
              Clinical Escalations &amp; Missed Doses
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {alerts.map((a: any) => (
              <Link
                key={a.id}
                href={a.resident_id ? `/residents/${a.resident_id}` : "/medicines"}
                className="block p-3 rounded-2xl bg-white dark:bg-[#0E2530] border border-[#EF5350]/30"
              >
                <p className="font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">{a.title}</p>
                <p className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">{a.description}</p>
              </Link>
            ))}
          </CardContent>
        </AnimatedCard>
      )}

      <AnimatedCard index={4}>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-xs font-extrabold text-[#4F6B7A] dark:text-[#8EB7C2] uppercase tracking-wider">
              Recent Medical Consultations
            </CardTitle>
            <Link href="/residents" className="text-xs font-extrabold text-[#008C95] dark:text-[#10BDB9] flex items-center">
              Residents <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {records.length === 0 ? (
            <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">
              No medical consultations recorded yet. Open a resident profile to record one.
            </p>
          ) : (
            records.slice(0, 5).map((r) => (
              <Link
                key={r.id}
                href={`/residents/${r.resident_id}`}
                className="block p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] border border-[#CBEAEC] dark:border-[#173B4B] hover:border-[#008C95] transition-colors"
              >
                <p className="font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
                  {r.resident_name} — {r.diagnosis}
                </p>
                <p className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">
                  {new Date(r.created_at).toLocaleString()}
                </p>
              </Link>
            ))
          )}
        </CardContent>
      </AnimatedCard>
    </div>
  );
}
