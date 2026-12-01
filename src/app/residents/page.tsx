"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Plus, BedDouble, ChevronRight, Users, AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { useAuth } from "@/context/AuthContext";

const STATUS_FILTERS = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "admission_pending", label: "Pending" },
  { id: "temporarily_hospitalized", label: "Hospitalized" },
  { id: "discharged", label: "Discharged" },
  { id: "transferred", label: "Transferred" },
];

export default function ResidentsPage() {
  const { hasPermission } = useAuth();
  const [residents, setResidents] = useState<any[]>([]);
  const [availableBeds, setAvailableBeds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [showAdd, setShowAdd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [dupWarning, setDupWarning] = useState<any[] | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    gender: "Male",
    ageEstimate: "",
    identityStatus: "verified",
    primaryDiagnosis: "",
    emergencyContact: "",
    bedId: "",
  });

  const canCreate = hasPermission("resident:create");

  const loadResidents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter !== "all") qs.set("status", statusFilter);
      const res = await fetch(`/api/residents?${qs.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load residents");
      setResidents(data.residents || []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadResidents();
  }, [loadResidents]);

  const openAddModal = async () => {
    setDupWarning(null);
    setError(null);
    setShowAdd(true);
    const facRes = await fetch("/api/facilities");
    if (facRes.ok) {
      const d = await facRes.json();
      setAvailableBeds((d.beds || []).filter((b: any) => !b.current_resident_id && b.status === "available"));
    }
  };

  const handleDirectAdmission = async (confirmDuplicate = false) => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          approvalMode: "approved",
          confirmDuplicate,
          bedId: form.bedId || undefined,
        }),
      });
      const data = await res.json();
      if (res.status === 409 && data.potentialDuplicates) {
        setDupWarning(data.potentialDuplicates);
        return;
      }
      if (!res.ok) {
        setError(data.error || "Unable to admit resident");
        return;
      }
      setShowAdd(false);
      setDupWarning(null);
      setForm({
        fullName: "",
        gender: "Male",
        ageEstimate: "",
        identityStatus: "verified",
        primaryDiagnosis: "",
        emergencyContact: "",
        bedId: "",
      });
      await loadResidents();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link href="/" className="h-9 w-9 rounded-xl bg-white border border-[#DCE4EA] flex items-center justify-center">
              <ArrowLeft className="h-4 w-4 text-[#172B3A]" />
            </Link>
            <div>
              <h1 className="text-lg font-black text-[#172B3A]">Residents Directory</h1>
              <p className="text-[11px] text-[#556B7A]">{residents.length} tenant-scoped records</p>
            </div>
          </div>
          {canCreate && (
            <Button onClick={openAddModal} size="sm" className="rounded-xl bg-[#123B4A] text-white text-xs font-bold">
              <Plus className="h-3.5 w-3.5 mr-1" /> Admit
            </Button>
          )}
        </div>

        <div className="relative">
          <Search className="h-4 w-4 text-[#556B7A] absolute left-3.5 top-3.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by resident name or RES number..."
            className="w-full h-11 rounded-2xl border border-[#DCE4EA] bg-white pl-10 pr-4 text-xs"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s.id}
              onClick={() => setStatusFilter(s.id)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap ${
                statusFilter === s.id ? "bg-[#123B4A] text-white" : "bg-white border border-[#DCE4EA] text-[#556B7A]"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {error && <div className="p-3 rounded-2xl bg-[#FFE4E6] text-[#E11D48] text-xs font-semibold">{error}</div>}

        {loading ? (
          <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] text-center text-xs text-[#556B7A]">
            Loading residents...
          </div>
        ) : residents.length === 0 ? (
          <div className="p-8 rounded-3xl bg-white border border-[#DCE4EA] text-center space-y-2">
            <Users className="h-8 w-8 text-[#123B4A] mx-auto opacity-60" />
            <p className="text-xs font-bold text-[#172B3A]">No residents found</p>
            <p className="text-[11px] text-[#556B7A]">Admit a resident directly or convert an approved rescue case.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {residents.map((r) => (
              <Link
                key={r.id}
                href={`/residents/${r.id}`}
                className="block p-4 rounded-3xl bg-white border border-[#DCE4EA] shadow-card hover:border-[#123B4A] transition-colors"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-11 w-11 rounded-2xl bg-[#E6F4F3] text-[#123B4A] flex items-center justify-center font-black shrink-0">
                      {(r.full_name || "R").charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-[#172B3A] truncate">{r.full_name}</p>
                      <p className="text-[11px] text-[#556B7A]">
                        {r.resident_number} • {r.gender}
                        {r.age_estimate ? ` • ${r.age_estimate}y` : ""}
                      </p>
                      <p className="text-[10px] text-[#556B7A] flex items-center gap-1 mt-0.5">
                        <BedDouble className="h-3 w-3 text-[#123B4A]" />
                        {r.room_number ? `Room ${r.room_number} • Bed ${r.bed_code || "-"}` : "Bed Unassigned"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="purple" className="text-[10px] uppercase">
                      {(r.resident_status || "active").replace(/_/g, " ")}
                    </Badge>
                    <ChevronRight className="h-4 w-4 text-[#556B7A]" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        <Modal isOpen={showAdd} onClose={() => setShowAdd(false)} title="Direct Resident Admission">
          <div className="space-y-3 text-xs">
            {dupWarning && (
              <div className="p-3 rounded-2xl bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] space-y-2">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4" /> Potential Duplicate Resident Found
                </p>
                {dupWarning.map((d) => (
                  <p key={d.id} className="text-[11px]">
                    {d.full_name} ({d.resident_number}) — {d.resident_status}
                  </p>
                ))}
                <Button size="sm" onClick={() => handleDirectAdmission(true)} className="rounded-xl bg-[#D97706] text-white text-xs font-bold">
                  Confirm New Separate Record
                </Button>
              </div>
            )}
            <input required placeholder="Resident Full Name (or Unknown Identifier) *" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3" />
            <div className="grid grid-cols-2 gap-2">
              <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-2.5">
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
              <input type="number" placeholder="Approx. Age" value={form.ageEstimate} onChange={(e) => setForm({ ...form, ageEstimate: e.target.value })} className="h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3" />
            </div>
            <select value={form.identityStatus} onChange={(e) => setForm({ ...form, identityStatus: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-2.5">
              <option value="verified">Verified Identity</option>
              <option value="approximate">Approximate Identity</option>
              <option value="unknown">Incomplete / Unknown Identity</option>
            </select>
            <select value={form.bedId} onChange={(e) => setForm({ ...form, bedId: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-2.5">
              <option value="">Assign Bed Later</option>
              {availableBeds.map((b) => (
                <option key={b.id} value={b.id}>
                  Room {b.room_number} • Bed {b.bed_code}
                </option>
              ))}
            </select>
            <input placeholder="Initial Condition / Diagnosis" value={form.primaryDiagnosis} onChange={(e) => setForm({ ...form, primaryDiagnosis: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3" />
            <input placeholder="Emergency Contact (optional)" value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3" />
            <Button onClick={() => handleDirectAdmission(false)} disabled={submitting || !form.fullName.trim()} className="w-full rounded-xl bg-[#123B4A] text-white font-bold text-xs">
              {submitting ? "Admitting..." : "Complete Direct Admission"}
            </Button>
          </div>
        </Modal>
      </div>
    </AppShell>
  );
}
