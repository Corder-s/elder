"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  BedDouble,
  Ambulance,
  ClipboardCheck,
  IndianRupee,
  CalendarDays,
  AlertTriangle,
  ChevronRight,
  UserPlus,
} from "lucide-react";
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

  const stats = dashboard?.stats || {};
  const setupIncomplete = dashboard?.organization && dashboard.organization.setup_completed === false;

  return (
    <div className="space-y-4">
      {setupIncomplete && (
        <Link
          href="/setup"
          className="block p-3.5 rounded-2xl bg-[#E6F4F3] border border-[#DDD6FE] hover:border-[#123B4A] transition-colors"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-black text-[#4C1D95]">Complete NGO Workspace Setup</p>
              <p className="text-[11px] text-[#556B7A]">
                Configure branches, rooms, departments, staff invitations &amp; existing residents.
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-[#123B4A]" />
          </div>
        </Link>
      )}

      <div>
        <h2 className="text-xl font-black text-[#172B3A]">
          Welcome, {user?.displayName || "Administrator"}
        </h2>
        <p className="text-xs text-[#556B7A] mt-0.5">
          {dashboard?.organization?.name || "NGO Workspace"} • Live Operations Overview
        </p>
      </div>

      {/* Live Statistics Cards */}
      <div className="grid grid-cols-2 gap-2.5">
        <Link href="/residents" className="p-3.5 rounded-2xl bg-[#F5F3FF] border border-[#DDD6FE] space-y-1">
          <div className="flex items-center justify-between">
            <Users className="h-4 w-4 text-[#123B4A]" />
            <span className="text-xl font-black text-[#172B3A]">{loading ? "…" : stats.activeResidents ?? 0}</span>
          </div>
          <span className="text-[11px] font-bold text-[#172B3A] block">Active Residents</span>
          <span className="text-[10px] text-[#556B7A]">
            {stats.hospitalizedResidents ?? 0} hospitalized
          </span>
        </Link>

        <Link href="/admissions" className="p-3.5 rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] space-y-1">
          <div className="flex items-center justify-between">
            <UserPlus className="h-4 w-4 text-[#16A34A]" />
            <span className="text-xl font-black text-[#172B3A]">{loading ? "…" : stats.pendingAdmissions ?? 0}</span>
          </div>
          <span className="text-[11px] font-bold text-[#172B3A] block">Pending Admissions</span>
          <span className="text-[10px] text-[#556B7A]">Awaiting intake approval</span>
        </Link>

        <Link href="/rescue-cases" className="p-3.5 rounded-2xl bg-[#FEF3C7] border border-[#FDE68A] space-y-1">
          <div className="flex items-center justify-between">
            <Ambulance className="h-4 w-4 text-[#D97706]" />
            <span className="text-xl font-black text-[#172B3A]">{loading ? "…" : stats.rescueCases ?? 0}</span>
          </div>
          <span className="text-[11px] font-bold text-[#172B3A] block">Active Rescue Cases</span>
          <span className="text-[10px] text-[#556B7A]">Open field cases</span>
        </Link>

        <Link href="/facilities" className="p-3.5 rounded-2xl bg-[#E0F2FE] border border-[#BAE6FD] space-y-1">
          <div className="flex items-center justify-between">
            <BedDouble className="h-4 w-4 text-[#0284C7]" />
            <span className="text-xl font-black text-[#172B3A]">
              {loading ? "…" : `${stats.availableBeds ?? 0}/${stats.totalBeds ?? 0}`}
            </span>
          </div>
          <span className="text-[11px] font-bold text-[#172B3A] block">Available Beds</span>
          <span className="text-[10px] text-[#556B7A]">{stats.occupiedBeds ?? 0} occupied</span>
        </Link>

        <Link href="/staff" className="p-3.5 rounded-2xl bg-white border border-[#DCE4EA] space-y-1">
          <div className="flex items-center justify-between">
            <Users className="h-4 w-4 text-[#123B4A]" />
            <span className="text-xl font-black text-[#172B3A]">{loading ? "…" : stats.employeeCount ?? 0}</span>
          </div>
          <span className="text-[11px] font-bold text-[#172B3A] block">Employees &amp; Staff</span>
          <span className="text-[10px] text-[#556B7A]">Active workspace members</span>
        </Link>

        <Link href="/tasks" className="p-3.5 rounded-2xl bg-white border border-[#DCE4EA] space-y-1">
          <div className="flex items-center justify-between">
            <ClipboardCheck className="h-4 w-4 text-[#123B4A]" />
            <span className="text-xl font-black text-[#172B3A]">{loading ? "…" : stats.pendingTasks ?? 0}</span>
          </div>
          <span className="text-[11px] font-bold text-[#172B3A] block">Pending Tasks</span>
          <span className="text-[10px] text-[#556B7A]">Care &amp; follow-ups</span>
        </Link>
      </div>

      {/* Finance Summary (only if authorized) */}
      {dashboard?.finance && (
        <Link href="/finance" className="block p-3.5 rounded-2xl bg-white border border-[#DCE4EA]">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#172B3A] flex items-center gap-1.5">
              <IndianRupee className="h-4 w-4 text-[#16A34A]" /> Finance Overview
            </span>
            <span className="text-[#556B7A]">
              Donations ₹{Number(dashboard.finance.total_donations || 0).toLocaleString("en-IN")} • Expenses ₹{Number(dashboard.finance.approved_expenses || 0).toLocaleString("en-IN")}
            </span>
          </div>
        </Link>
      )}

      {/* Clinical Alerts */}
      {(dashboard?.clinicalAlerts || []).length > 0 && (
        <div className="p-4 rounded-2xl bg-[#FFE4E6]/60 border border-[#FECDD3] space-y-2 text-xs">
          <p className="font-black text-[#9F1239] flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4" /> Clinical Escalations ({dashboard.clinicalAlerts.length})
          </p>
          {dashboard.clinicalAlerts.slice(0, 3).map((al: any) => (
            <div key={al.id} className="p-2.5 rounded-xl bg-white text-[#172B3A]">
              <p className="font-bold">{al.title}</p>
              <p className="text-[11px] text-[#556B7A]">{al.description}</p>
            </div>
          ))}
        </div>
      )}

      {/* Upcoming Events & Recent Activity */}
      <div className="p-4 rounded-2xl bg-white border border-[#DCE4EA] space-y-2 text-xs">
        <p className="font-black text-[#172B3A] flex items-center gap-1.5">
          <CalendarDays className="h-4 w-4 text-[#123B4A]" /> Upcoming Events &amp; Recent Audit Activity
        </p>
        {(dashboard?.upcomingEvents || []).length === 0 && (dashboard?.recentActivity || []).length === 0 ? (
          <p className="text-[#556B7A]">No recent activity recorded yet.</p>
        ) : (
          <div className="space-y-1.5">
            {(dashboard?.upcomingEvents || []).slice(0, 3).map((ev: any) => (
              <div key={ev.id} className="p-2 rounded-xl bg-[#F5F7FA] flex justify-between">
                <span className="font-bold">{ev.title}</span>
                <span className="text-[#556B7A]">{new Date(ev.event_date).toLocaleDateString()}</span>
              </div>
            ))}
            {(dashboard?.recentActivity || []).slice(0, 4).map((act: any) => (
              <div key={act.id} className="p-2 rounded-xl bg-[#F5F7FA] flex justify-between text-[11px]">
                <span className="font-semibold text-[#172B3A]">{act.action.replace(/_/g, " ")} ({act.entity_name})</span>
                <span className="text-[#556B7A]">{new Date(act.created_at).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
