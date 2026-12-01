"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Calendar, ChevronRight, FolderLock, Heart, Pill, RefreshCw, Stethoscope } from "lucide-react";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AnimatedCard } from "@/components/motion/MotionPrimitives";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";

export function FamilyDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFamily = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard");
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed to load family updates");
      setData(j);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFamily();
  }, [loadFamily]);

  if (loading) return <DashboardSkeleton />;

  const linkedResidents: any[] = data?.linkedResidents || [];
  const upcomingSchedules: any[] = data?.upcomingSchedules || [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
            {user?.displayName || "Family Portal"}
          </h2>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] mt-0.5">
            Consent-scoped updates for your loved ones
          </p>
        </div>
        <Badge variant="secondary" className="text-[10px] uppercase">Family Access</Badge>
      </div>

      {error && (
        <div className="p-3 rounded-2xl bg-[#EF5350]/12 border border-[#EF5350]/40 text-[#C62828] dark:text-[#FF8A80] text-xs flex items-center justify-between">
          <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4" />{error}</span>
          <button type="button" onClick={loadFamily} className="font-bold underline flex items-center gap-1">
            <RefreshCw className="h-3 w-3" /> Retry
          </button>
        </div>
      )}

      {linkedResidents.length === 0 ? (
        <AnimatedCard className="p-5 text-center space-y-2">
          <Heart className="h-7 w-7 text-[#008C95] dark:text-[#10BDB9] mx-auto" />
          <p className="text-sm font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">No Linked Resident Yet</p>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2]">
            Ask your NGO Administrator to link your verified account to your family member&apos;s resident profile.
          </p>
        </AnimatedCard>
      ) : (
        linkedResidents.map((r, idx) => (
          <AnimatedCard key={r.id} index={idx}>
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-teal-cta text-white font-black flex items-center justify-center text-sm shrink-0 shadow-soft">
                    {(r.full_name || "R").slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-base font-black text-[#102B3B] dark:text-[#EBF9FA]">{r.full_name}</h3>
                    <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2]">
                      {r.resident_number} {r.room_number ? `• Room ${r.room_number}` : ""} {r.bed_code ? `• Bed ${r.bed_code}` : ""}
                    </p>
                  </div>
                </div>
                <Badge variant="success" className="uppercase text-[10px]">
                  {(r.resident_status || "active").replace(/_/g, " ")}
                </Badge>
              </div>

              <div className="grid grid-cols-4 gap-2 pt-3 border-t border-[#CBEAEC] dark:border-[#173B4B] text-center">
                <Link href={`/residents/${r.id}`} className="p-2.5 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] flex flex-col items-center gap-1 hover:bg-[#DDF7F8]/60 transition-colors">
                  <Stethoscope className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" />
                  <span className="text-[10px] font-bold">Profile</span>
                </Link>
                <Link href={`/residents/${r.id}`} className="p-2.5 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] flex flex-col items-center gap-1 hover:bg-[#DDF7F8]/60 transition-colors">
                  <Pill className="h-4 w-4 text-[#4DBD75]" />
                  <span className="text-[10px] font-bold">Meds</span>
                </Link>
                <Link href="/documents" className="p-2.5 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] flex flex-col items-center gap-1 hover:bg-[#DDF7F8]/60 transition-colors">
                  <FolderLock className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" />
                  <span className="text-[10px] font-bold">Docs</span>
                </Link>
                <Link href="/visitors" className="p-2.5 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] flex flex-col items-center gap-1 hover:bg-[#DDF7F8]/60 transition-colors">
                  <Calendar className="h-4 w-4 text-[#FFB52E]" />
                  <span className="text-[10px] font-bold">Visits</span>
                </Link>
              </div>
            </CardContent>
          </AnimatedCard>
        ))
      )}

      <AnimatedCard index={linkedResidents.length + 1}>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-xs font-extrabold uppercase tracking-wider text-[#4F6B7A] dark:text-[#8EB7C2]">
            Recent Medication &amp; Care Schedule
          </CardTitle>
          <Link href="/residents" className="text-xs font-extrabold text-[#008C95] dark:text-[#10BDB9] flex items-center">
            Details <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {upcomingSchedules.length === 0 ? (
            <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">No medication updates scheduled.</p>
          ) : (
            upcomingSchedules.map((s) => (
              <div key={s.id} className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] flex items-center justify-between">
                <div>
                  <p className="font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">{s.medicine_name}</p>
                  <p className="text-[10px] text-[#4F6B7A] dark:text-[#8EB7C2]">
                    {s.resident_name} • {new Date(s.scheduled_for).toLocaleString()}
                  </p>
                </div>
                <Badge variant={s.status === "administered" ? "success" : "secondary"} className="text-[9px] uppercase">
                  {s.status}
                </Badge>
              </div>
            ))
          )}
        </CardContent>
      </AnimatedCard>
    </div>
  );
}
