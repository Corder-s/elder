"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardCheck, Ambulance, BedDouble, BookOpen } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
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

  const stats = dashboard?.stats || {};
  const tasks = dashboard?.pendingTasksList || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-[#172B3A]">{user?.displayName || "Operations Staff"}</h2>
          <p className="text-xs text-[#556B7A] mt-0.5">{activeOrgName || "Operations"} • Daily Duties &amp; Logistics</p>
        </div>
        <span className="text-[10px] font-bold text-[#123B4A] uppercase tracking-wider bg-[#E6F4F3] px-2.5 py-1 rounded-full">
          Staff
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/admissions" className="p-4 rounded-2xl bg-[#F5F3FF] border border-[#DDD6FE]">
          <span className="text-[11px] font-medium text-[#556B7A] block">Pending Admissions</span>
          <span className="text-2xl font-black text-[#172B3A]">{loading ? "…" : stats.pendingAdmissions ?? 0}</span>
        </Link>
        <Link href="/rescue-cases" className="p-4 rounded-2xl bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-medium text-[#556B7A] block">Open Rescues</span>
            <span className="text-2xl font-black text-[#172B3A]">{loading ? "…" : stats.rescueCases ?? 0}</span>
          </div>
          <Ambulance className="h-5 w-5 text-[#D97706]" />
        </Link>
        <Link href="/facilities" className="p-4 rounded-2xl bg-[#E0F2FE] border border-[#BAE6FD] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-medium text-[#556B7A] block">Available Beds</span>
            <span className="text-2xl font-black text-[#172B3A]">{loading ? "…" : stats.availableBeds ?? 0}</span>
          </div>
          <BedDouble className="h-5 w-5 text-[#0284C7]" />
        </Link>
        <Link href="/diary" className="p-4 rounded-2xl bg-[#DCFCE7] border border-[#BBF7D0] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-medium text-[#556B7A] block">Daily Diary</span>
            <span className="text-xs font-bold text-[#16A34A]">Log Meals / Shift →</span>
          </div>
          <BookOpen className="h-5 w-5 text-[#16A34A]" />
        </Link>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-xs font-bold text-[#556B7A] uppercase tracking-wider flex items-center gap-1.5">
              <ClipboardCheck className="h-4 w-4 text-[#123B4A]" /> Assigned Operational Tasks
            </CardTitle>
            <Link href="/tasks" className="text-xs font-bold text-[#123B4A]">All Tasks</Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {tasks.length === 0 ? (
            <p className="text-[#556B7A]">No pending tasks assigned.</p>
          ) : (
            tasks.map((t: any) => (
              <div key={t.id} className="p-3 rounded-2xl bg-[#F5F7FA] border border-[#DCE4EA] flex items-center justify-between">
                <div>
                  <span className="font-bold text-[#172B3A] block">{t.title}</span>
                  <span className="text-[11px] text-[#556B7A] uppercase">{t.priority} • {t.task_category || "general"}</span>
                </div>
                <span className="text-[10px] font-bold text-[#D97706] bg-[#FEF3C7] px-2.5 py-0.5 rounded-full uppercase">
                  {t.status}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
