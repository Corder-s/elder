"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { UserCheck, Search, CheckCircle2, Clock, BedDouble, ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";

export default function AdmissionsPage() {
  const [admissions, setAdmissions] = useState<any[]>([]);
  const [beds, setBeds] = useState<any[]>([]);
  const [selectedAdmission, setSelectedAdmission] = useState<any | null>(null);
  const [targetBedId, setTargetBedId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [admRes, facRes] = await Promise.all([
        fetch("/api/admissions", { cache: "no-store" }),
        fetch("/api/facilities", { cache: "no-store" }),
      ]);
      if (admRes.ok) {
        const d = await admRes.json();
        setAdmissions(d.admissions || []);
      }
      if (facRes.ok) {
        const f = await facRes.json();
        setBeds((f.beds || []).filter((b: any) => !b.current_resident_id && b.status === "available"));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleApprove = async () => {
    if (!selectedAdmission) return;
    setError(null);
    const res = await fetch("/api/admissions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        admissionId: selectedAdmission.id,
        action: "approve",
        bedId: targetBedId || undefined,
      }),
    });
    const d = await res.json();
    if (!res.ok) setError(d.error || "Failed to approve admission");
    else {
      setSelectedAdmission(null);
      setTargetBedId("");
      await loadAll();
    }
  };

  const filtered = admissions.filter((a) => {
    const matchSearch =
      (a.resident_name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (a.admission_number || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = filterStatus === "all" || a.approval_status === filterStatus;
    return matchSearch && matchStatus;
  });

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/" className="h-9 w-9 rounded-xl bg-white border border-[#DCE4EA] flex items-center justify-center">
              <ArrowLeft className="h-4 w-4 text-[#172B3A]" />
            </Link>
            <div>
              <h1 className="text-lg font-black text-[#172B3A]">Admissions &amp; Intake</h1>
              <p className="text-[11px] text-[#556B7A]">{admissions.length} recorded admissions</p>
            </div>
          </div>
          <Link href="/residents">
            <Button size="sm" className="rounded-xl bg-[#123B4A] text-white text-xs font-bold">
              Direct Admit
            </Button>
          </Link>
        </div>

        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search resident name or ADM number..."
          icon={<Search className="h-4 w-4 text-[#556B7A]" />}
          className="h-11 rounded-2xl bg-white border-[#DCE4EA] text-xs"
        />

        <div className="flex gap-1.5">
          {["all", "pending_review", "approved", "rejected"].map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold uppercase ${
                filterStatus === s ? "bg-[#123B4A] text-white" : "bg-white border border-[#DCE4EA] text-[#556B7A]"
              }`}
            >
              {s.replace("_", " ")}
            </button>
          ))}
        </div>

        {error && <div className="p-3 rounded-2xl bg-[#FFE4E6] text-[#E11D48] text-xs font-semibold">{error}</div>}

        {loading ? (
          <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] text-xs text-[#556B7A]">Loading admissions...</div>
        ) : filtered.length === 0 ? (
          <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] text-center text-xs text-[#556B7A]">
            No admissions matching filters.
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((adm) => (
              <div key={adm.id} className="p-4 rounded-3xl bg-white border border-[#DCE4EA] shadow-card space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link href={`/residents/${adm.resident_id}`} className="text-sm font-black text-[#172B3A] hover:underline">
                      {adm.resident_name}
                    </Link>
                    <p className="text-[11px] text-[#556B7A]">
                      {adm.admission_number} • {adm.admission_type.replace(/_/g, " ")} • {new Date(adm.admitted_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant="purple" className="text-[10px] uppercase">
                    {adm.approval_status === "approved" ? <CheckCircle2 className="h-3 w-3 mr-1" /> : <Clock className="h-3 w-3 mr-1" />}
                    {adm.approval_status}
                  </Badge>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-[#556B7A] flex items-center gap-1">
                    <BedDouble className="h-3.5 w-3.5 text-[#123B4A]" />
                    {adm.room_number ? `Room ${adm.room_number} • Bed ${adm.bed_code || "-"}` : "No bed allocated"}
                  </span>
                  {adm.approval_status === "pending_review" && (
                    <Button size="sm" onClick={() => setSelectedAdmission(adm)} className="rounded-xl bg-[#16A34A] text-white text-xs font-bold">
                      <UserCheck className="h-3.5 w-3.5 mr-1" /> Approve &amp; Assign Bed
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <Modal isOpen={Boolean(selectedAdmission)} onClose={() => setSelectedAdmission(null)} title="Approve Admission & Allocate Bed">
          <div className="space-y-3 text-xs">
            <p>Resident: <strong>{selectedAdmission?.resident_name}</strong></p>
            <select value={targetBedId} onChange={(e) => setTargetBedId(e.target.value)} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3">
              <option value="">Approve without bed (assign later)</option>
              {beds.map((b) => (
                <option key={b.id} value={b.id}>
                  Room {b.room_number} • Bed {b.bed_code}
                </option>
              ))}
            </select>
            <Button onClick={handleApprove} className="w-full rounded-xl bg-[#16A34A] text-white font-bold text-xs">
              Confirm Approval
            </Button>
          </div>
        </Modal>
      </div>
    </AppShell>
  );
}
