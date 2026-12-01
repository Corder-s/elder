"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, CheckSquare, Users } from "lucide-react";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnimatedCard, AnimatedCounter } from "@/components/motion/MotionPrimitives";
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
          <h2 className="text-xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
            {user?.displayName || "Volunteer Workspace"}
          </h2>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] mt-0.5">
            Care Volunteer • Assigned Activities &amp; Events
          </p>
        </div>
        <span className="text-[10px] font-extrabold text-[#006C78] dark:text-[#10BDB9] uppercase tracking-wider bg-[#DDF7F8] dark:bg-[#123341] px-3 py-1 rounded-full">
          Volunteer
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <AnimatedCard index={0} className="p-3.5">
          <span className="text-[10px] font-bold uppercase text-[#4F6B7A] dark:text-[#8EB7C2] block">Tasks</span>
          <span className="text-2xl font-black text-[#008C95] dark:text-[#10BDB9] mt-0.5 block">
            <AnimatedCounter value={Number(stats.pendingTasks ?? tasks.length)} />
          </span>
        </AnimatedCard>
        <AnimatedCard index={1} className="p-3.5">
          <span className="text-[10px] font-bold uppercase text-[#4F6B7A] dark:text-[#8EB7C2] block">Events</span>
          <span className="text-2xl font-black text-[#4DBD75] mt-0.5 block">
            <AnimatedCounter value={events.length} />
          </span>
        </AnimatedCard>
        <AnimatedCard index={2} className="p-3.5">
          <span className="text-[10px] font-bold uppercase text-[#4F6B7A] dark:text-[#8EB7C2] block">Residents</span>
          <span className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA] mt-0.5 block">
            <AnimatedCounter value={Number(stats.activeResidents ?? 0)} />
          </span>
        </AnimatedCard>
      </div>

      <AnimatedCard index={3}>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-xs font-extrabold uppercase tracking-wider text-[#4F6B7A] dark:text-[#8EB7C2]">
            Upcoming NGO Events
          </CardTitle>
          <Link href="/events" className="text-xs font-extrabold text-[#008C95] dark:text-[#10BDB9]">
            View All →
          </Link>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {events.length === 0 ? (
            <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">No upcoming events scheduled.</p>
          ) : (
            events.map((ev) => (
              <div key={ev.id} className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] flex items-center gap-2.5">
                <Calendar className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" />
                <div>
                  <p className="font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">{ev.title}</p>
                  <p className="text-[10px] text-[#4F6B7A] dark:text-[#8EB7C2]">
                    {new Date(ev.event_date).toLocaleDateString()} • {ev.location || "Campus"}
                  </p>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </AnimatedCard>

      <div className="grid grid-cols-2 gap-2.5 text-xs font-bold">
        <Link href="/tasks" className="p-3.5 rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] flex items-center justify-between shadow-card">
          <span className="flex items-center gap-2"><CheckSquare className="h-4 w-4 text-[#008C95]" /> My Tasks</span>
          <ArrowRight className="h-3.5 w-3.5 text-[#4F6B7A]" />
        </Link>
        <Link href="/visitors" className="p-3.5 rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] flex items-center justify-between shadow-card">
          <span className="flex items-center gap-2"><Users className="h-4 w-4 text-[#008C95]" /> Visitor Desk</span>
          <ArrowRight className="h-3.5 w-3.5 text-[#4F6B7A]" />
        </Link>
      </div>
    </div>
  );
}
