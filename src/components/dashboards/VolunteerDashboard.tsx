"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckSquare, Calendar, Users, ArrowRight } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";

export function VolunteerDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <DashboardSkeleton />;

  const stats = data?.stats || {};
  const events: any[] = data?.upcomingEvents || [];
  const tasks: any[] = data?.pendingTasksList || [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-[#172B3A] dark:text-[#F0F6F9]">
            {user?.displayName || "Volunteer Workspace"}
          </h2>
          <p className="text-xs text-[#516472] dark:text-[#9BB4C2] mt-0.5">
            Care Volunteer • Assigned Activities &amp; Events
          </p>
        </div>
        <span className="text-[10px] font-bold text-[#123B4A] dark:text-[#89C9C3] uppercase tracking-wider bg-[#E6F4F3] dark:bg-[#17303C] px-2.5 py-1 rounded-full">
          Volunteer
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#12232D] border border-[#DCE4EA] dark:border-[#1F3946] shadow-card">
          <span className="text-[10px] font-bold uppercase text-[#516472] dark:text-[#9BB4C2] block">Tasks</span>
          <span className="text-2xl font-black text-[#123B4A] dark:text-[#89C9C3] mt-0.5 block">{stats.pendingTasks ?? tasks.length}</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#12232D] border border-[#DCE4EA] dark:border-[#1F3946] shadow-card">
          <span className="text-[10px] font-bold uppercase text-[#516472] dark:text-[#9BB4C2] block">Events</span>
          <span className="text-2xl font-black text-[#168C83] mt-0.5 block">{events.length}</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#12232D] border border-[#DCE4EA] dark:border-[#1F3946] shadow-card">
          <span className="text-[10px] font-bold uppercase text-[#516472] dark:text-[#9BB4C2] block">Residents</span>
          <span className="text-2xl font-black text-[#172B3A] dark:text-[#F0F6F9] mt-0.5 block">{stats.activeResidents ?? 0}</span>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-[#516472] dark:text-[#9BB4C2]">
            Upcoming NGO Events
          </CardTitle>
          <Link href="/events" className="text-xs font-bold text-[#168C83]">View All &rarr;</Link>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {events.length === 0 ? (
            <p className="text-[#516472] dark:text-[#9BB4C2]">No upcoming events scheduled.</p>
          ) : (
            events.map((ev) => (
              <div key={ev.id} className="p-3 rounded-xl bg-[#F5F7FA] dark:bg-[#17303C] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Calendar className="h-4 w-4 text-[#168C83]" />
                  <div>
                    <p className="font-bold text-[#172B3A] dark:text-[#F0F6F9]">{ev.title}</p>
                    <p className="text-[10px] text-[#516472] dark:text-[#9BB4C2]">
                      {new Date(ev.event_date).toLocaleDateString()} • {ev.location || "Campus"}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-2.5 text-xs font-bold">
        <Link href="/tasks" className="p-3.5 rounded-2xl bg-white dark:bg-[#12232D] border border-[#DCE4EA] dark:border-[#1F3946] flex items-center justify-between">
          <span className="flex items-center gap-2"><CheckSquare className="h-4 w-4 text-[#168C83]" /> My Tasks</span>
          <ArrowRight className="h-3.5 w-3.5 text-[#516472]" />
        </Link>
        <Link href="/diary" className="p-3.5 rounded-2xl bg-white dark:bg-[#12232D] border border-[#DCE4EA] dark:border-[#1F3946] flex items-center justify-between">
          <span className="flex items-center gap-2"><Users className="h-4 w-4 text-[#123B4A] dark:text-[#89C9C3]" /> Daily Diary</span>
          <ArrowRight className="h-3.5 w-3.5 text-[#516472]" />
        </Link>
      </div>
    </div>
  );
}
