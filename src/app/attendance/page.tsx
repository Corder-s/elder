"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { CalendarCheck2, Search, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/AuthContext";

export default function AttendancePage() {
  const { hasPermission } = useAuth();
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [residents, setResidents] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [attRes, resRes] = await Promise.all([
        fetch(`/api/attendance?date=${encodeURIComponent(date)}`),
        fetch("/api/residents?status=active"),
      ]);
      const attJson = await attRes.json();
      const resJson = await resRes.json();
      if (!attRes.ok) throw new Error(attJson.error || "Failed to load attendance");
      setAttendance(attJson.attendance || []);
      setResidents(resJson.residents || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const markStatus = async (residentId: string, status: string) => {
    setError(null);
    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ residentId, date, status }),
    });
    const j = await res.json();
    if (!res.ok) setError(j.error || "Failed to update attendance");
    else await loadData();
  };

  const attByResident = new Map(attendance.map((a) => [a.resident_id, a]));
  const rows = (residents.length > 0 ? residents : attendance.map((a) => ({
    id: a.resident_id,
    full_name: a.resident_name,
    resident_number: a.resident_number,
    room_number: a.room_number,
  }))).filter((r) => (r.full_name || "").toLowerCase().includes(searchQuery.toLowerCase()));

  const presentCount = rows.filter((r) => attByResident.get(r.id)?.status === "present").length;

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/" className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-[#DCE4EA] text-[#172B3A]">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-black text-[#172B3A]">Resident Roll Call</h1>
              <p className="text-[11px] text-[#556B7A]">Live daily attendance synced to PostgreSQL</p>
            </div>
          </div>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-9 rounded-xl border border-[#DCE4EA] bg-white px-2.5 text-xs font-bold text-[#172B3A]"
          />
        </div>

        {error && (
          <div className="p-3 rounded-2xl bg-[#FFE4E6] text-[#E11D48] text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-white border border-[#DCE4EA] shadow-card">
            <span className="text-[10px] font-bold uppercase text-[#556B7A]">Marked Present</span>
            <p className="text-xl font-black text-[#16A34A] mt-0.5">{presentCount} / {rows.length}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-white border border-[#DCE4EA] shadow-card flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase text-[#556B7A]">Selected Date</span>
              <p className="text-sm font-black text-[#172B3A] mt-0.5">{date}</p>
            </div>
            <CalendarCheck2 className="h-6 w-6 text-[#123B4A]" />
          </div>
        </div>

        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search resident name..."
          icon={<Search className="h-4 w-4 text-[#556B7A]" />}
          className="h-11 rounded-2xl bg-white border-[#DCE4EA] text-xs"
        />

        {loading ? (
          <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] text-center text-xs text-[#556B7A]">Loading roll call...</div>
        ) : rows.length === 0 ? (
          <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] text-center text-xs text-[#556B7A]">No active residents found.</div>
        ) : (
          <div className="space-y-2.5">
            {rows.map((r) => {
              const entry = attByResident.get(r.id);
              const status = entry?.status || "unmarked";
              return (
                <div key={r.id} className="p-3.5 rounded-2xl bg-white border border-[#DCE4EA] shadow-card flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-black text-[#172B3A]">{r.full_name}</p>
                    <p className="text-[10px] text-[#556B7A]">
                      {r.resident_number} {r.room_number ? `• Room ${r.room_number}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {hasPermission("attendance:mark") ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void markStatus(r.id, "present")}
                          className={`px-2.5 py-1 rounded-xl text-[10px] font-bold flex items-center gap-1 border ${
                            status === "present"
                              ? "bg-[#16A34A] text-white border-[#16A34A]"
                              : "bg-[#F5F7FA] text-[#556B7A] border-[#DCE4EA]"
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3" /> Present
                        </button>
                        <button
                          type="button"
                          onClick={() => void markStatus(r.id, "hospitalized")}
                          className={`px-2.5 py-1 rounded-xl text-[10px] font-bold border ${
                            status === "hospitalized"
                              ? "bg-[#EA580C] text-white border-[#EA580C]"
                              : "bg-[#F5F7FA] text-[#556B7A] border-[#DCE4EA]"
                          }`}
                        >
                          Hospital
                        </button>
                      </>
                    ) : (
                      <Badge variant="purple" className="text-[10px] uppercase">{status}</Badge>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
