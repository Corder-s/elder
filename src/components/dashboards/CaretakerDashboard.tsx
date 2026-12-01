"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { HeartPulse, ClipboardCheck, Pill, AlertCircle, BookOpen } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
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

  const stats = dashboard?.stats || {};

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-[#172B3A]">{user?.displayName || "Nurse / Caretaker"}</h2>
          <p className="text-xs text-[#556B7A] mt-0.5">{activeOrgName || "Nursing Care"} • Daily Care &amp; Vitals</p>
        </div>
        <span className="text-[10px] font-bold text-[#123B4A] uppercase tracking-wider bg-[#E6F4F3] px-2.5 py-1 rounded-full">
          Nurse
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/residents" className="p-4 rounded-2xl bg-[#DCFCE7]/60 border border-[#BBF7D0] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-medium text-[#556B7A] block">Assigned Residents</span>
            <span className="text-2xl font-black text-[#172B3A]">{loading ? "…" : stats.activeResidents ?? 0}</span>
          </div>
          <HeartPulse className="h-5 w-5 text-[#16A34A]" />
        </Link>

        <Link href="/medicines" className="p-4 rounded-2xl bg-[#FFE4E6]/60 border border-[#FECDD3] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-medium text-[#556B7A] block">Pending Medicines</span>
            <span className="text-2xl font-black text-[#172B3A]">{loading ? "…" : stats.pendingMedications ?? 0}</span>
          </div>
          <Pill className="h-5 w-5 text-[#E11D48]" />
        </Link>

        <Link href="/tasks" className="p-4 rounded-2xl bg-[#FEF3C7]/60 border border-[#FDE68A] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-medium text-[#556B7A] block">Open Care Tasks</span>
            <span className="text-2xl font-black text-[#172B3A]">{loading ? "…" : stats.pendingTasks ?? 0}</span>
          </div>
          <ClipboardCheck className="h-5 w-5 text-[#D97706]" />
        </Link>

        <Link href="/diary" className="p-4 rounded-2xl bg-[#E6F4F3]/60 border border-[#E9D5FF] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-medium text-[#556B7A] block">Shift Handover</span>
            <span className="text-sm font-black text-[#123B4A]">Open Diary →</span>
          </div>
          <BookOpen className="h-5 w-5 text-[#123B4A]" />
        </Link>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-xs font-bold text-[#556B7A] uppercase tracking-wider">
              Due Medication Schedules
            </CardTitle>
            <Link href="/medicines" className="text-xs font-bold text-[#123B4A]">View All</Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {schedules.length === 0 ? (
            <p className="text-[#556B7A]">All scheduled doses are up to date.</p>
          ) : (
            schedules.slice(0, 6).map((s) => (
              <Link
                key={s.id}
                href={`/residents/${s.resident_id}`}
                className="flex items-center justify-between p-3 rounded-2xl bg-[#F5F7FA] border border-[#DCE4EA]"
              >
                <div>
                  <p className="font-bold text-[#172B3A]">{s.resident_name} — {s.medicine_name} ({s.dosage})</p>
                  <p className="text-[11px] text-[#556B7A]">{new Date(s.scheduled_for).toLocaleString()}</p>
                </div>
                <AlertCircle className="h-4 w-4 text-[#D97706]" />
              </Link>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
