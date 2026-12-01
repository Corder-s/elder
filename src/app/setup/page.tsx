"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  GitBranch,
  BedDouble,
  Layers,
  UserPlus,
  Users,
  CheckCircle2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";

const STEPS = [
  { id: "profile", label: "Organization Profile", icon: Building2 },
  { id: "branches", label: "Branches", icon: GitBranch },
  { id: "facilities", label: "Rooms & Beds", icon: BedDouble },
  { id: "departments", label: "Departments", icon: Layers },
  { id: "staff", label: "Invite Staff", icon: UserPlus },
  { id: "residents", label: "Import Residents", icon: Users },
  { id: "complete", label: "Complete Setup", icon: CheckCircle2 },
];

export default function WorkspaceSetupWizardPage() {
  const router = useRouter();
  const [activeIdx, setActiveIdx] = useState(0);
  const [setupData, setSetupData] = useState<any>(null);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [branchForm, setBranchForm] = useState({ name: "", code: "", address: "" });
  const [roomForm, setRoomForm] = useState({ roomNumber: "", wardName: "General Care", totalBeds: "4" });
  const [deptForm, setDeptForm] = useState({ name: "", code: "", branchId: "" });
  const [inviteForm, setInviteForm] = useState({ name: "", email: "", roleId: "", branchId: "" });
  const [csvText, setCsvText] = useState("Ramesh Sharma,Male,74,101");

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [setupRes, staffRes] = await Promise.all([
        fetch("/api/setup", { cache: "no-store" }),
        fetch("/api/staff", { cache: "no-store" }),
      ]);
      if (setupRes.ok) {
        setSetupData(await setupRes.json());
      }
      if (staffRes.ok) {
        const s = await staffRes.json();
        setRoles(s.roles || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const markStepAndNext = async (stepId: string) => {
    await fetch("/api/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_step", step: stepId }),
    });
    await loadAll();
    setActiveIdx((i) => Math.min(STEPS.length - 1, i + 1));
  };

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMsg(null);
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_branch", ...branchForm }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Failed to add branch");
      else {
        setMsg(`Branch "${branchForm.name}" created.`);
        setBranchForm({ name: "", code: "", address: "" });
        await markStepAndNext("branches");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/facilities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "room",
          roomNumber: roomForm.roomNumber,
          wardName: roomForm.wardName,
          totalBeds: parseInt(roomForm.totalBeds, 10) || 2,
        }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Failed to add room");
      else {
        setMsg(`Room ${roomForm.roomNumber} created.`);
        setRoomForm({ roomNumber: "", wardName: "General Care", totalBeds: "4" });
        await markStepAndNext("facilities");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddDept = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_department", ...deptForm }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Failed to create department");
      else {
        setMsg(`Department "${deptForm.name}" saved.`);
        setDeptForm({ name: "", code: "", branchId: "" });
        await loadAll();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleInviteStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: inviteForm.name,
          email: inviteForm.email,
          roleId: inviteForm.roleId || roles[0]?.id,
          branchId: inviteForm.branchId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Failed to invite staff");
      else {
        setMsg(
          data.devInvitationToken
            ? `Invited ${inviteForm.email}! Local token: ${data.devInvitationToken}`
            : `Invited ${inviteForm.email}.`
        );
        setInviteForm({ name: "", email: "", roleId: "", branchId: "" });
        await markStepAndNext("staff");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleImportResidents = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const parsed = csvText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [fullName, gender, ageEstimate, roomNumber] = line.split(",").map((x) => x.trim());
          return { fullName, gender, ageEstimate, roomNumber };
        });

      const res = await fetch("/api/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "import_residents", residents: parsed }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Failed to import residents");
      else {
        setMsg(`Imported ${data.importedCount} residents cleanly.`);
        await loadAll();
        setActiveIdx(6);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteSetup = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "complete_setup" }),
      });
      if (res.ok) {
        router.replace("/");
      }
    } finally {
      setSaving(false);
    }
  };

  const completedSteps: string[] = Array.isArray(setupData?.organization?.setup_completed_steps)
    ? setupData.organization.setup_completed_steps
    : [];

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/" className="h-9 w-9 rounded-xl bg-white border border-[#DCE4EA] flex items-center justify-center">
              <ArrowLeft className="h-4 w-4 text-[#172B3A]" />
            </Link>
            <div>
              <h1 className="text-lg font-black text-[#172B3A]">NGO Workspace Setup Wizard</h1>
              <p className="text-[11px] text-[#556B7A]">
                {setupData?.organization?.name || "Workspace"} • {completedSteps.length}/6 stages configured
              </p>
            </div>
          </div>
        </div>

        {/* Step Navigation Pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {STEPS.map((s, idx) => {
            const Icon = s.icon;
            const active = activeIdx === idx;
            const done = completedSteps.includes(s.id);
            return (
              <button
                key={s.id}
                onClick={() => {
                  setActiveIdx(idx);
                  setError(null);
                  setMsg(null);
                }}
                className={`px-3 py-2 rounded-2xl text-[11px] font-bold whitespace-nowrap flex items-center gap-1.5 border ${
                  active
                    ? "bg-[#123B4A] text-white border-[#123B4A]"
                    : done
                    ? "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]"
                    : "bg-white text-[#556B7A] border-[#DCE4EA]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>

        {error && <div className="p-3 rounded-2xl bg-[#FFE4E6] text-[#E11D48] text-xs font-semibold">{error}</div>}
        {msg && <div className="p-3 rounded-2xl bg-[#DCFCE7] text-[#16A34A] text-xs font-semibold">{msg}</div>}

        {loading ? (
          <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] text-xs text-[#556B7A]">
            Loading setup state...
          </div>
        ) : (
          <div className="p-5 rounded-3xl bg-white border border-[#DCE4EA] shadow-card space-y-4 text-xs">
            {activeIdx === 0 && (
              <div className="space-y-3">
                <h2 className="text-sm font-black text-[#172B3A]">1. Verified Organization Profile</h2>
                <div className="p-3.5 rounded-2xl bg-[#F5F7FA] border border-[#DCE4EA] space-y-1">
                  <p><strong>Organization:</strong> {setupData?.organization?.name}</p>
                  <p><strong>Registration #:</strong> {setupData?.organization?.registration_number || "-"}</p>
                  <p><strong>Location:</strong> {setupData?.organization?.city}, {setupData?.organization?.state}</p>
                </div>
                <Button onClick={() => markStepAndNext("profile")} className="w-full rounded-2xl bg-[#123B4A] text-white font-bold text-xs">
                  Confirm Profile &amp; Continue →
                </Button>
              </div>
            )}

            {activeIdx === 1 && (
              <form onSubmit={handleAddBranch} className="space-y-3">
                <h2 className="text-sm font-black text-[#172B3A]">2. Configure Branches ({(setupData?.branches || []).length})</h2>
                <input required placeholder="Branch Name" value={branchForm.name} onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3" />
                <input required placeholder="Branch Code (e.g. BR-02)" value={branchForm.code} onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3" />
                <input placeholder="Branch Address" value={branchForm.address} onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3" />
                <div className="flex gap-2">
                  <Button type="submit" disabled={saving} className="flex-1 rounded-xl bg-[#123B4A] text-white font-bold text-xs">Add Branch</Button>
                  <Button type="button" variant="outline" onClick={() => markStepAndNext("branches")} className="rounded-xl text-xs font-bold">Skip / Next</Button>
                </div>
              </form>
            )}

            {activeIdx === 2 && (
              <form onSubmit={handleAddRoom} className="space-y-3">
                <h2 className="text-sm font-black text-[#172B3A]">
                  3. Setup Rooms &amp; Beds ({setupData?.counts?.rooms_count || 0} rooms, {setupData?.counts?.beds_count || 0} beds)
                </h2>
                <input required placeholder="Room Number (e.g. 101)" value={roomForm.roomNumber} onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3" />
                <input placeholder="Ward Name" value={roomForm.wardName} onChange={(e) => setRoomForm({ ...roomForm, wardName: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3" />
                <input type="number" min="1" placeholder="Total Beds" value={roomForm.totalBeds} onChange={(e) => setRoomForm({ ...roomForm, totalBeds: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3" />
                <div className="flex gap-2">
                  <Button type="submit" disabled={saving} className="flex-1 rounded-xl bg-[#123B4A] text-white font-bold text-xs">Create Room &amp; Beds</Button>
                  <Button type="button" variant="outline" onClick={() => markStepAndNext("facilities")} className="rounded-xl text-xs font-bold">Next</Button>
                </div>
              </form>
            )}

            {activeIdx === 3 && (
              <form onSubmit={handleAddDept} className="space-y-3">
                <h2 className="text-sm font-black text-[#172B3A]">4. Departments ({(setupData?.departments || []).length})</h2>
                <input required placeholder="Department Name (e.g. Geriatric Care)" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3" />
                <input placeholder="Code (e.g. MED)" value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3" />
                <div className="flex gap-2">
                  <Button type="submit" disabled={saving} className="flex-1 rounded-xl bg-[#123B4A] text-white font-bold text-xs">Add Department</Button>
                  <Button type="button" variant="outline" onClick={() => markStepAndNext("departments")} className="rounded-xl text-xs font-bold">Next</Button>
                </div>
              </form>
            )}

            {activeIdx === 4 && (
              <form onSubmit={handleInviteStaff} className="space-y-3">
                <h2 className="text-sm font-black text-[#172B3A]">5. Invite Staff &amp; Assign Roles</h2>
                <input placeholder="Employee Name" value={inviteForm.name} onChange={(e) => setInviteForm({ ...inviteForm, name: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3" />
                <input required type="email" placeholder="Employee Email *" value={inviteForm.email} onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3" />
                <select value={inviteForm.roleId || roles[0]?.id || ""} onChange={(e) => setInviteForm({ ...inviteForm, roleId: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3">
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <Button type="submit" disabled={saving} className="flex-1 rounded-xl bg-[#123B4A] text-white font-bold text-xs">Send Invitation</Button>
                  <Button type="button" variant="outline" onClick={() => markStepAndNext("staff")} className="rounded-xl text-xs font-bold">Next</Button>
                </div>
              </form>
            )}

            {activeIdx === 5 && (
              <form onSubmit={handleImportResidents} className="space-y-3">
                <h2 className="text-sm font-black text-[#172B3A]">
                  6. Import Existing Residents ({setupData?.counts?.residents_count || 0} active)
                </h2>
                <p className="text-[#556B7A]">Paste CSV rows: <code>FullName,Gender,Age,RoomNumber</code></p>
                <textarea rows={4} value={csvText} onChange={(e) => setCsvText(e.target.value)} className="w-full rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] p-3 font-mono text-xs" />
                <div className="flex gap-2">
                  <Button type="submit" disabled={saving} className="flex-1 rounded-xl bg-[#123B4A] text-white font-bold text-xs">Import Residents</Button>
                  <Button type="button" variant="outline" onClick={() => markStepAndNext("residents")} className="rounded-xl text-xs font-bold">Skip / Next</Button>
                </div>
              </form>
            )}

            {activeIdx === 6 && (
              <div className="space-y-4 text-center py-2">
                <CheckCircle2 className="h-10 w-10 text-[#16A34A] mx-auto" />
                <h2 className="text-base font-black text-[#172B3A]">Workspace Ready</h2>
                <p className="text-[#556B7A]">
                  Branches: {setupData?.branches?.length || 1} • Departments: {setupData?.departments?.length || 0} • Rooms: {setupData?.counts?.rooms_count || 0} • Residents: {setupData?.counts?.residents_count || 0}
                </p>
                <Button onClick={handleCompleteSetup} disabled={saving} className="w-full h-11 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs">
                  {saving ? "Finalizing..." : "Complete Setup & Enter Operational Dashboard →"}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
