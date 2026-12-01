"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Stethoscope, Calendar, AlertCircle, Pill, ChevronRight } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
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

  const stats = dashboard?.stats || {};
  const alerts = dashboard?.clinicalAlerts || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-[#172B3A]">{user?.displayName || "Medical Officer"}</h2>
          <p className="text-xs text-[#556B7A] mt-0.5">{activeOrgName || "Medical Care"} • Doctor Workspace</p>
        </div>
        <span className="text-[10px] font-bold text-[#123B4A] uppercase tracking-wider bg-[#E6F4F3] px-2.5 py-1 rounded-full">
          Doctor
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/residents" className="p-4 rounded-2xl bg-[#E0F2FE]/60 border border-[#BAE6FD] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-medium text-[#556B7A] block">Active Patients</span>
            <span className="text-2xl font-black text-[#172B3A]">{loading ? "…" : stats.activeResidents ?? 0}</span>
          </div>
          <Stethoscope className="h-5 w-5 text-[#0284C7]" />
        </Link>

        <Link href="/medicines" className="p-4 rounded-2xl bg-[#E6F4F3]/60 border border-[#E9D5FF] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-medium text-[#556B7A] block">Pending Doses</span>
            <span className="text-2xl font-black text-[#172B3A]">{loading ? "…" : stats.pendingMedications ?? 0}</span>
          </div>
          <Pill className="h-5 w-5 text-[#123B4A]" />
        </Link>

        <Link href="/tasks" className="p-4 rounded-2xl bg-[#FEF3C7]/60 border border-[#FDE68A] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-medium text-[#556B7A] block">Clinical Alerts</span>
            <span className="text-2xl font-black text-[#172B3A]">{loading ? "…" : alerts.length}</span>
          </div>
          <AlertCircle className="h-5 w-5 text-[#D97706]" />
        </Link>

        <Link href="/medical-records" className="p-4 rounded-2xl bg-[#FFE4E6]/60 border border-[#FECDD3] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-medium text-[#556B7A] block">Consultations</span>
            <span className="text-2xl font-black text-[#172B3A]">{loading ? "…" : records.length}</span>
          </div>
          <Calendar className="h-5 w-5 text-[#E11D48]" />
        </Link>
      </div>

      {alerts.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold text-[#9F1239] uppercase tracking-wider">
              Clinical Escalations &amp; Missed Doses
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {alerts.map((a: any) => (
              <Link
                key={a.id}
                href={a.resident_id ? `/residents/${a.resident_id}` : "/medicines"}
                className="block p-3 rounded-2xl bg-[#FFE4E6]/40 border border-[#FECDD3]"
              >
                <p className="font-bold text-[#172B3A]">{a.title}</p>
                <p className="text-[11px] text-[#556B7A]">{a.description}</p>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-xs font-bold text-[#556B7A] uppercase tracking-wider">
              Recent Medical Consultations
            </CardTitle>
            <Link href="/residents" className="text-xs font-bold text-[#123B4A] flex items-center">
              Residents <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {records.length === 0 ? (
            <p className="text-[#556B7A]">No medical consultations recorded yet. Open a resident profile to record one.</p>
          ) : (
            records.slice(0, 5).map((r) => (
              <Link
                key={r.id}
                href={`/residents/${r.resident_id}`}
                className="block p-3 rounded-2xl bg-[#F5F7FA] border border-[#DCE4EA]"
              >
                <p className="font-bold text-[#172B3A]">{r.resident_name} — {r.diagnosis}</p>
                <p className="text-[11px] text-[#556B7A]">{new Date(r.created_at).toLocaleString()}</p>
              </Link>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
