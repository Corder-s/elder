"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Users, Search, Plus, ArrowLeft, LogIn, LogOut, AlertCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { useAuth } from "@/context/AuthContext";

export default function VisitorsPage() {
  const { hasPermission } = useAuth();
  const [visits, setVisits] = useState<any[]>([]);
  const [residents, setResidents] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [form, setForm] = useState({ fullName: "", phone: "", relationship: "Family", residentId: "", purpose: "Family Visit" });

  const loadVisits = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [vRes, rRes] = await Promise.all([
        fetch(`/api/visitors${searchQuery.trim() ? `?search=${encodeURIComponent(searchQuery)}` : ""}`),
        fetch("/api/residents?status=active"),
      ]);
      const vj = await vRes.json();
      if (!vRes.ok) throw new Error(vj.error || "Failed to load visits");
      setVisits(vj.visits || []);
      if (rRes.ok) {
        const rj = await rRes.json();
        setResidents(rj.residents || []);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [searchQuery]);

  useEffect(() => {
    void loadVisits();
  }, [loadVisits]);

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/visitors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "check_in", ...form, residentId: form.residentId || null }),
    });
    const j = await res.json();
    if (!res.ok) setError(j.error || "Failed to check in visitor");
    else {
      setIsAddModalOpen(false);
      setForm({ fullName: "", phone: "", relationship: "Family", residentId: "", purpose: "Family Visit" });
      await loadVisits();
    }
  };

  const handleCheckOut = async (visitId: string) => {
    const res = await fetch("/api/visitors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "check_out", visitId }),
    });
    if (res.ok) await loadVisits();
  };

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/" className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-[#DCE4EA] text-[#172B3A]">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-black text-[#172B3A]">Visitor Register</h1>
              <p className="text-[11px] text-[#556B7A]">Live check-in &amp; masked ID verification</p>
            </div>
          </div>
          {hasPermission("visitor:log") && (
            <Button size="sm" onClick={() => setIsAddModalOpen(true)} className="bg-[#123B4A] text-white text-xs h-9 rounded-xl font-bold px-3 flex items-center gap-1">
              <Plus className="h-4 w-4" /> Check In
            </Button>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-2xl bg-[#FFE4E6] text-[#E11D48] text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search visitor name or phone..."
          icon={<Search className="h-4 w-4 text-[#556B7A]" />}
          className="h-11 rounded-2xl bg-white border-[#DCE4EA] text-xs"
        />

        {loading ? (
          <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] text-center text-xs text-[#556B7A]">Loading visits...</div>
        ) : visits.length === 0 ? (
          <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] text-center text-xs text-[#556B7A]">No visitor logs recorded yet.</div>
        ) : (
          <div className="space-y-2.5">
            {visits.map((v) => (
              <div key={v.id} className="p-4 rounded-3xl bg-white border border-[#DCE4EA] shadow-card flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-[#E6F4F3] text-[#123B4A] flex items-center justify-center">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-black text-[#172B3A]">{v.visitor_name} ({v.relationship || "Guest"})</p>
                    <p className="text-[10px] text-[#556B7A]">
                      Resident: {v.resident_name || "General Desk"} • {v.purpose}
                    </p>
                    <p className="text-[10px] text-[#556B7A] flex items-center gap-1">
                      <LogIn className="h-3 w-3 text-[#16A34A]" /> {new Date(v.checked_in_at).toLocaleString()}
                    </p>
                  </div>
                </div>
                {v.checked_out_at ? (
                  <Badge variant="secondary" className="text-[10px]">Checked Out</Badge>
                ) : hasPermission("visitor:log") ? (
                  <Button size="sm" variant="outline" onClick={() => void handleCheckOut(v.id)} className="rounded-xl text-[10px] font-bold flex items-center gap-1">
                    <LogOut className="h-3 w-3" /> Check Out
                  </Button>
                ) : (
                  <Badge variant="success" className="text-[10px]">Active</Badge>
                )}
              </div>
            ))}
          </div>
        )}

        <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Check In Visitor">
          <form onSubmit={handleCheckIn} className="space-y-3 pt-2">
            <Input required placeholder="Visitor Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            <Input required placeholder="Mobile Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input placeholder="Relationship (e.g. Son, Daughter)" value={form.relationship} onChange={(e) => setForm({ ...form, relationship: e.target.value })} />
            <select value={form.residentId} onChange={(e) => setForm({ ...form, residentId: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3 text-xs">
              <option value="">General Office / No specific resident</option>
              {residents.map((r) => (
                <option key={r.id} value={r.id}>{r.full_name} ({r.resident_number})</option>
              ))}
            </select>
            <Input required placeholder="Purpose of Visit" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
            <Button type="submit" className="w-full h-11 rounded-2xl bg-[#123B4A] text-white font-bold text-xs">Confirm Check-In</Button>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
