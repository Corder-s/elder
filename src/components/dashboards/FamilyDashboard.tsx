"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Heart, Stethoscope, Pill, Calendar, FolderLock, ChevronRight, RefreshCw, AlertCircle } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
          <h2 className="text-xl font-black text-[#172B3A] dark:text-[#F0F6F9]">
            {user?.displayName || "Family Portal"}
          </h2>
          <p className="text-xs text-[#516472] dark:text-[#9BB4C2] mt-0.5">
            Consent-scoped updates for your linked resident(s)
          </p>
        </div>
        <Badge variant="secondary" className="text-[10px] uppercase">Family Access</Badge>
      </div>

      {error && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-[#DC3545] text-xs flex items-center justify-between">
          <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4" />{error}</span>
          <button type="button" onClick={loadFamily} className="font-bold underline flex items-center gap-1">
            <RefreshCw className="h-3 w-3" /> Retry
          </button>
        </div>
      )}

      {linkedResidents.length === 0 ? (
        <Card>
          <CardContent className="p-5 text-center space-y-2">
            <Heart className="h-7 w-7 text-[#168C83] mx-auto" />
            <p className="text-sm font-bold text-[#172B3A] dark:text-[#F0F6F9]">No Linked Resident Yet</p>
            <p className="text-xs text-[#516472] dark:text-[#9BB4C2]">
              Ask your NGO Administrator to link your verified account to your family member&apos;s resident profile.
            </p>
          </CardContent>
        </Card>
      ) : (
        linkedResidents.map((r) => (
          <Card key={r.id}>
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-[#123B4A] text-white font-black flex items-center justify-center text-sm shrink-0">
                    {(r.full_name || "R").slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-base font-black text-[#172B3A] dark:text-[#F0F6F9]">{r.full_name}</h3>
                    <p className="text-xs text-[#516472] dark:text-[#9BB4C2]">
                      {r.resident_number} {r.room_number ? `• Room ${r.room_number}` : ""} {r.bed_code ? `• Bed ${r.bed_code}` : ""}
                    </p>
                  </div>
                </div>
                <Badge variant="success" className="uppercase text-[10px]">
                  {(r.resident_status || "active").replace(/_/g, " ")}
                </Badge>
              </div>

              <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[#DCE4EA] dark:border-[#1F3946] text-center">
                <Link href={`/residents/${r.id}`} className="p-2 rounded-xl bg-[#F5F7FA] dark:bg-[#17303C] flex flex-col items-center gap-1 hover:opacity-90">
                  <Stethoscope className="h-4 w-4 text-[#123B4A] dark:text-[#89C9C3]" />
                  <span className="text-[10px] font-bold">Profile</span>
                </Link>
                <Link href={`/residents/${r.id}`} className="p-2 rounded-xl bg-[#F5F7FA] dark:bg-[#17303C] flex flex-col items-center gap-1 hover:opacity-90">
                  <Pill className="h-4 w-4 text-[#168C83]" />
                  <span className="text-[10px] font-bold">Meds</span>
                </Link>
                <Link href="/documents" className="p-2 rounded-xl bg-[#F5F7FA] dark:bg-[#17303C] flex flex-col items-center gap-1 hover:opacity-90">
                  <FolderLock className="h-4 w-4 text-[#123B4A] dark:text-[#89C9C3]" />
                  <span className="text-[10px] font-bold">Docs</span>
                </Link>
                <Link href="/visitors" className="p-2 rounded-xl bg-[#F5F7FA] dark:bg-[#17303C] flex flex-col items-center gap-1 hover:opacity-90">
                  <Calendar className="h-4 w-4 text-[#168C83]" />
                  <span className="text-[10px] font-bold">Visits</span>
                </Link>
              </div>
            </CardContent>
          </Card>
        ))
      )}

      <Card>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-[#516472] dark:text-[#9BB4C2]">
            Recent Medication &amp; Care Schedule
          </CardTitle>
          <Link href="/residents" className="text-xs font-bold text-[#168C83] flex items-center">
            Details <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {upcomingSchedules.length === 0 ? (
            <p className="text-[#516472] dark:text-[#9BB4C2]">No medication updates scheduled.</p>
          ) : (
            upcomingSchedules.map((s) => (
              <div key={s.id} className="p-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#17303C] flex items-center justify-between">
                <div>
                  <p className="font-bold text-[#172B3A] dark:text-[#F0F6F9]">{s.medicine_name}</p>
                  <p className="text-[10px] text-[#516472] dark:text-[#9BB4C2]">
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
      </Card>
    </div>
  );
}
