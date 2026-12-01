"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  BedDouble,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  FolderLock,
  HeartHandshake,
  Pill,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { AnimatedButton, AnimatedCard, AnimatedTabs } from "@/components/motion/MotionPrimitives";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";

type ProfileTab = "overview" | "clinical" | "care" | "docs_visits" | "timeline";

export default function ResidentProfilePage() {
  const params = useParams();
  const residentId = String(params?.id || "");
  const { hasPermission } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ProfileTab>("overview");
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    personal: true,
    accommodation: true,
    admissions: true,
  });

  const [newStatus, setNewStatus] = useState("");
  const [statusReason, setStatusReason] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!residentId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/residents/${residentId}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Unable to load resident profile");
      }
      setData(json);
      setNewStatus(json.resident?.resident_status || "active");
    } catch (e: any) {
      setError(e.message || "Error loading resident");
    } finally {
      setLoading(false);
    }
  }, [residentId]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const toggleSection = (key: string) =>
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleLifecycleChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStatus || !residentId) return;
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/residents/${residentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ residentStatus: newStatus, reason: statusReason.trim() || undefined }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update resident status");
      showToast("Resident lifecycle status updated", "success");
      setStatusReason("");
      await loadProfile();
    } catch (e: any) {
      showToast(e.message || "Could not update status", "error");
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <DashboardSkeleton />
      </AppShell>
    );
  }

  if (error || !data?.resident) {
    return (
      <AppShell>
        <AnimatedCard className="p-6 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-[#EF5350] mx-auto" />
          <h1 className="text-base font-black text-[#102B3B] dark:text-[#EBF9FA]">
            Unable to Load Resident Profile
          </h1>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2]">{error || "Record unavailable"}</p>
          <div className="flex justify-center gap-2">
            <Link href="/residents">
              <AnimatedButton variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Residents
              </AnimatedButton>
            </Link>
            <AnimatedButton variant="gradient" size="sm" onClick={loadProfile}>
              <RefreshCw className="h-3.5 w-3.5" /> Retry
            </AnimatedButton>
          </div>
        </AnimatedCard>
      </AppShell>
    );
  }

  const r = data.resident;
  const perms = data.permissions || {};
  const canUpdateResident = hasPermission("resident:update");
  const emergency =
    typeof r.emergency_contact === "object" && r.emergency_contact
      ? `${r.emergency_contact.name || "Contact"} (${r.emergency_contact.phone || "N/A"})`
      : r.emergency_contact || "Not specified";

  const initials = (r.full_name || "R")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p: string) => p[0].toUpperCase())
    .join("");

  return (
    <AppShell>
      <div className="space-y-4">
        {/* Top Back Bar */}
        <div className="flex items-center justify-between">
          <Link
            href="/residents"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] text-xs font-extrabold text-[#102B3B] dark:text-[#EBF9FA] shadow-card"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Residents</span>
          </Link>
          <AnimatedButton variant="outline" size="sm" onClick={loadProfile}>
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </AnimatedButton>
        </div>

        {/* Central Resident Identity Card */}
        <AnimatedCard className="p-5 bg-gradient-to-br from-white to-[#DDF7F8]/45 dark:from-[#0E2530] dark:to-[#123341]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="h-16 w-16 rounded-3xl bg-teal-cta text-white font-black text-xl flex items-center justify-center shadow-floating shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-black text-[#102B3B] dark:text-[#EBF9FA] truncate">
                    {r.full_name}
                  </h1>
                  <Badge variant="default" className="text-[10px]">
                    {r.resident_number}
                  </Badge>
                </div>
                <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] mt-1">
                  {r.age_estimate ? `${r.age_estimate} yrs` : "Age recorded"}
                  {r.gender ? ` • ${r.gender}` : ""}
                  {r.branch_name ? ` • ${r.branch_name}` : ""}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <Badge
                    variant={
                      r.resident_status === "active"
                        ? "success"
                        : r.resident_status === "temporarily_hospitalized"
                        ? "warning"
                        : "secondary"
                    }
                    className="uppercase text-[10px]"
                  >
                    {(r.resident_status || "active").replace(/_/g, " ")}
                  </Badge>
                  {(r.room_number || r.active_bed_code) && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#006C78] dark:text-[#10BDB9] bg-[#DDF7F8] dark:bg-[#123341] px-2.5 py-0.5 rounded-full">
                      <BedDouble className="h-3.5 w-3.5" />
                      Room {r.room_number || "-"} {r.active_bed_code ? `• Bed ${r.active_bed_code}` : ""}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {perms.canMedical && (
              <Link href={`/medical-records?residentId=${encodeURIComponent(r.id)}`}>
                <AnimatedButton variant="secondary" size="sm" className="rounded-2xl">
                  <Stethoscope className="h-3.5 w-3.5" />
                  <span>Open Clinical Chart</span>
                </AnimatedButton>
              </Link>
            )}
          </div>
        </AnimatedCard>

        {/* Smooth Sliding Tab Bar */}
        <AnimatedTabs
          layoutId="resident-profile-tabs"
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: "overview", label: "Overview" },
            { id: "clinical", label: "Medical & Meds" },
            { id: "care", label: "Nursing & Diary" },
            { id: "docs_visits", label: "Docs & Visits" },
            { id: "timeline", label: "Timeline" },
          ]}
          className="overflow-x-auto"
        />

        {/* TAB 1: Overview, Personal Info, Accommodation & Admissions */}
        {activeTab === "overview" && (
          <div className="space-y-3 text-xs">
            <AnimatedCard index={0} className="p-4 space-y-3">
              <button
                type="button"
                onClick={() => toggleSection("personal")}
                className="w-full flex items-center justify-between font-extrabold text-sm text-[#102B3B] dark:text-[#EBF9FA]"
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" /> Personal &amp; Emergency Details
                </span>
                {expandedSections.personal ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              {expandedSections.personal && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#CBEAEC] dark:border-[#173B4B]">
                  <div className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341]">
                    <span className="text-[10px] uppercase font-bold text-[#4F6B7A] dark:text-[#8EB7C2] block">Primary Diagnosis</span>
                    <span className="font-bold text-[#102B3B] dark:text-[#EBF9FA]">{r.primary_diagnosis || "Not specified"}</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341]">
                    <span className="text-[10px] uppercase font-bold text-[#4F6B7A] dark:text-[#8EB7C2] block">Emergency Contact</span>
                    <span className="font-bold text-[#102B3B] dark:text-[#EBF9FA]">{emergency}</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341]">
                    <span className="text-[10px] uppercase font-bold text-[#4F6B7A] dark:text-[#8EB7C2] block">Identity Verification</span>
                    <span className="font-bold capitalize text-[#102B3B] dark:text-[#EBF9FA]">{r.identity_status || "Pending"}</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341]">
                    <span className="text-[10px] uppercase font-bold text-[#4F6B7A] dark:text-[#8EB7C2] block">Admitted On</span>
                    <span className="font-bold text-[#102B3B] dark:text-[#EBF9FA]">
                      {r.admitted_at ? new Date(r.admitted_at).toLocaleDateString() : "Recorded"}
                    </span>
                  </div>
                </div>
              )}
            </AnimatedCard>

            <AnimatedCard index={1} className="p-4 space-y-3">
              <button
                type="button"
                onClick={() => toggleSection("admissions")}
                className="w-full flex items-center justify-between font-extrabold text-sm text-[#102B3B] dark:text-[#EBF9FA]"
              >
                <span className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-[#4DBD75]" /> Admission History ({(data.admissions || []).length})
                </span>
                {expandedSections.admissions ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              {expandedSections.admissions && (
                <div className="space-y-2 pt-2 border-t border-[#CBEAEC] dark:border-[#173B4B]">
                  {(data.admissions || []).length === 0 ? (
                    <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">No admission records found.</p>
                  ) : (
                    data.admissions.map((adm: any) => (
                      <div key={adm.id} className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] flex items-center justify-between">
                        <div>
                          <p className="font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
                            {adm.admission_number} {adm.room_number ? `• Room ${adm.room_number}` : ""}
                          </p>
                          <p className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">
                            {new Date(adm.admitted_at).toLocaleDateString()}
                            {adm.admitted_by_name ? ` • By ${adm.admitted_by_name}` : ""}
                          </p>
                        </div>
                        <Badge variant="success" className="uppercase text-[10px]">
                          {adm.approval_status}
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              )}
            </AnimatedCard>

            {canUpdateResident && (
              <AnimatedCard index={2} className="p-4 space-y-3">
                <h2 className="text-sm font-extrabold text-[#102B3B] dark:text-[#EBF9FA] flex items-center gap-2">
                  <HeartHandshake className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" /> Lifecycle &amp; Status Management
                </h2>
                <form onSubmit={handleLifecycleChange} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="h-10 rounded-2xl border border-[#CBEAEC] dark:border-[#173B4B] bg-[#F5FCFD] dark:bg-[#123341] px-3 font-bold"
                  >
                    <option value="active">Active</option>
                    <option value="temporarily_hospitalized">Temporarily Hospitalized</option>
                    <option value="transferred">Transferred</option>
                    <option value="discharged">Discharged</option>
                    <option value="reunited">Reunited with Family</option>
                  </select>
                  <input
                    value={statusReason}
                    onChange={(e) => setStatusReason(e.target.value)}
                    placeholder="Reason / Transition notes"
                    className="h-10 rounded-2xl border border-[#CBEAEC] dark:border-[#173B4B] bg-[#F5FCFD] dark:bg-[#123341] px-3"
                  />
                  <AnimatedButton type="submit" variant="gradient" size="sm" loading={updatingStatus}>
                    Update Status
                  </AnimatedButton>
                </form>
              </AnimatedCard>
            )}
          </div>
        )}

        {/* TAB 2: Medical Records & Prescriptions (Permission-Gated) */}
        {activeTab === "clinical" && (
          <div className="space-y-3 text-xs">
            {!perms.canMedical && !perms.canPrescriptions ? (
              <AnimatedCard className="p-6 text-center space-y-2">
                <ShieldCheck className="h-7 w-7 text-[#008C95] mx-auto" />
                <p className="font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
                  Clinical Access Restricted
                </p>
                <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">
                  Medical histories and prescriptions are visible only to authorized clinicians or approved family guardians.
                </p>
              </AnimatedCard>
            ) : (
              <>
                {perms.canMedical && (
                  <AnimatedCard index={0} className="p-4 space-y-2.5">
                    <h2 className="text-sm font-extrabold flex items-center gap-2 text-[#102B3B] dark:text-[#EBF9FA]">
                      <Stethoscope className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" /> Medical Consultations ({(data.medicalRecords || []).length})
                    </h2>
                    {(data.medicalRecords || []).length === 0 ? (
                      <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">No consultations recorded yet.</p>
                    ) : (
                      data.medicalRecords.map((m: any) => (
                        <div key={m.id} className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">{m.diagnosis}</span>
                            <Badge variant="secondary" className="text-[10px] capitalize">{m.record_type}</Badge>
                          </div>
                          {m.clinical_notes && <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">{m.clinical_notes}</p>}
                          <p className="text-[10px] text-[#4F6B7A] dark:text-[#8EB7C2]">
                            {new Date(m.record_date).toLocaleDateString()} {m.doctor_name ? `• Dr. ${m.doctor_name}` : ""}
                          </p>
                        </div>
                      ))
                    )}
                  </AnimatedCard>
                )}

                {perms.canPrescriptions && (
                  <AnimatedCard index={1} className="p-4 space-y-2.5">
                    <h2 className="text-sm font-extrabold flex items-center gap-2 text-[#102B3B] dark:text-[#EBF9FA]">
                      <Pill className="h-4 w-4 text-[#4DBD75]" /> Prescriptions ({(data.prescriptions || []).length})
                    </h2>
                    {(data.prescriptions || []).length === 0 ? (
                      <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">No prescriptions logged.</p>
                    ) : (
                      data.prescriptions.map((p: any) => (
                        <div key={p.id} className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] flex items-center justify-between gap-2">
                          <div>
                            <p className="font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">{p.medicine_name} {p.dosage}</p>
                            <p className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">{p.frequency} • {p.instructions}</p>
                          </div>
                          <Badge variant={p.is_active ? "success" : "secondary"}>{p.is_active ? "Active" : "Ended"}</Badge>
                        </div>
                      ))
                    )}
                  </AnimatedCard>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 3: Nursing Vitals, Care Tasks & Daily Diary */}
        {activeTab === "care" && (
          <div className="space-y-3 text-xs">
            {perms.canVitals && (
              <AnimatedCard index={0} className="p-4 space-y-2.5">
                <h2 className="text-sm font-extrabold flex items-center gap-2 text-[#102B3B] dark:text-[#EBF9FA]">
                  <Activity className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" /> Recent Nursing Vitals ({(data.nursingObservations || []).length})
                </h2>
                {(data.nursingObservations || []).length === 0 ? (
                  <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">No vitals logged yet.</p>
                ) : (
                  data.nursingObservations.slice(0, 8).map((v: any) => (
                    <div key={v.id} className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] space-y-1">
                      <div className="flex flex-wrap gap-1.5">
                        {v.blood_pressure_systolic && <Badge variant="secondary">BP {v.blood_pressure_systolic}/{v.blood_pressure_diastolic}</Badge>}
                        {v.pulse_rate && <Badge variant="secondary">Pulse {v.pulse_rate}</Badge>}
                        {v.spo2_percentage && <Badge variant="success">SpO2 {v.spo2_percentage}%</Badge>}
                        {v.temperature_f && <Badge variant="secondary">Temp {v.temperature_f}°F</Badge>}
                      </div>
                      {v.notes && <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">{v.notes}</p>}
                      <p className="text-[10px] text-[#4F6B7A] dark:text-[#8EB7C2]">{new Date(v.recorded_at).toLocaleString()}</p>
                    </div>
                  ))
                )}
              </AnimatedCard>
            )}

            {perms.canDiary && (
              <AnimatedCard index={1} className="p-4 space-y-2.5">
                <h2 className="text-sm font-extrabold flex items-center gap-2 text-[#102B3B] dark:text-[#EBF9FA]">
                  <BookOpen className="h-4 w-4 text-[#4DBD75]" /> Activities &amp; Daily Care Diary ({(data.activities || []).length})
                </h2>
                {(data.activities || []).length === 0 ? (
                  <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">No diary logs recorded yet.</p>
                ) : (
                  data.activities.map((a: any) => (
                    <div key={a.id} className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] space-y-1">
                      <div className="flex justify-between font-bold">
                        <span className="capitalize text-[#008C95] dark:text-[#10BDB9]">{a.entry_type}</span>
                        <span className="text-[10px] text-[#4F6B7A]">{new Date(a.entry_date).toLocaleDateString()}</span>
                      </div>
                      <p className="text-[#102B3B] dark:text-[#EBF9FA]">{a.content}</p>
                    </div>
                  ))
                )}
              </AnimatedCard>
            )}
          </div>
        )}

        {/* TAB 4: Documents & Visitors */}
        {activeTab === "docs_visits" && (
          <div className="space-y-3 text-xs">
            {perms.canDocuments && (
              <AnimatedCard index={0} className="p-4 space-y-2.5">
                <h2 className="text-sm font-extrabold flex items-center gap-2 text-[#102B3B] dark:text-[#EBF9FA]">
                  <FolderLock className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" /> Documents ({(data.documents || []).length})
                </h2>
                {(data.documents || []).length === 0 ? (
                  <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">No resident documents attached.</p>
                ) : (
                  data.documents.map((doc: any) => (
                    <div key={doc.id} className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-[#008C95]" />
                        <div>
                          <p className="font-bold text-[#102B3B] dark:text-[#EBF9FA]">{doc.title || doc.file_name}</p>
                          <p className="text-[10px] text-[#4F6B7A] uppercase">{doc.document_type}</p>
                        </div>
                      </div>
                      {doc.is_confidential && <Badge variant="warning">Confidential</Badge>}
                    </div>
                  ))
                )}
              </AnimatedCard>
            )}

            {perms.canVisitors && (
              <AnimatedCard index={1} className="p-4 space-y-2.5">
                <h2 className="text-sm font-extrabold flex items-center gap-2 text-[#102B3B] dark:text-[#EBF9FA]">
                  <Users className="h-4 w-4 text-[#FFB52E]" /> Visitors ({(data.visitors || []).length})
                </h2>
                {(data.visitors || []).length === 0 ? (
                  <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">No visitor logs recorded.</p>
                ) : (
                  data.visitors.map((v: any) => (
                    <div key={v.id} className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] flex items-center justify-between">
                      <div>
                        <p className="font-bold text-[#102B3B] dark:text-[#EBF9FA]">{v.visitor_name} ({v.relationship || "Visitor"})</p>
                        <p className="text-[10px] text-[#4F6B7A]">{v.purpose || "Family Visit"}</p>
                      </div>
                      <span className="text-[10px] text-[#4F6B7A]">{new Date(v.checked_in_at).toLocaleDateString()}</span>
                    </div>
                  ))
                )}
              </AnimatedCard>
            )}
          </div>
        )}

        {/* TAB 5: Unified Chronological Timeline */}
        {activeTab === "timeline" && (
          <AnimatedCard className="p-4 space-y-3 text-xs">
            <h2 className="text-sm font-extrabold flex items-center gap-2 text-[#102B3B] dark:text-[#EBF9FA]">
              <Clock className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" /> Authorized Care Timeline
            </h2>
            {(data.timeline || []).length === 0 ? (
              <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">No timeline events yet.</p>
            ) : (
              <div className="space-y-2.5 border-l-2 border-[#CBEAEC] dark:border-[#173B4B] pl-3.5 ml-1.5">
                {data.timeline.map((ev: any, idx: number) => (
                  <div key={idx} className="relative p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341]">
                    <span className="absolute -left-[21px] top-4 h-2.5 w-2.5 rounded-full bg-[#10BDB9] border-2 border-white dark:border-[#0E2530]" />
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">{ev.title}</span>
                      <span className="text-[10px] text-[#4F6B7A] dark:text-[#8EB7C2] shrink-0">
                        <Calendar className="h-3 w-3 inline mr-1" />
                        {new Date(ev.at).toLocaleDateString()}
                      </span>
                    </div>
                    {ev.detail && <p className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2] mt-0.5">{ev.detail}</p>}
                  </div>
                ))}
              </div>
            )}
          </AnimatedCard>
        )}
      </div>
    </AppShell>
  );
}
