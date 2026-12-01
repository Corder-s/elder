"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import {
  Activity,
  AlertCircle,
  Calendar,
  ExternalLink,
  FileHeart,
  Pill,
  Plus,
  RefreshCw,
  Stethoscope,
  User,
} from "lucide-react";

interface ResidentOption {
  id: string;
  resident_number: string;
  full_name: string;
  gender?: string | null;
  age_estimate?: number | null;
  room_number?: string | null;
  bed_code?: string | null;
  resident_status?: string;
}

interface MedicalRecordRow {
  id: string;
  record_date: string;
  record_type: string;
  diagnosis: string;
  clinical_notes?: string | null;
  follow_up_date?: string | null;
  resident_id: string;
  resident_name: string;
  resident_number: string;
  doctor_name?: string | null;
}

interface PrescriptionRow {
  id: string;
  medicine_name: string;
  dosage: string;
  frequency?: string | null;
  route?: string | null;
  instructions?: string | null;
  is_active: boolean;
  prescriber_name?: string | null;
}

interface ObservationRow {
  id: string;
  blood_pressure_systolic?: number | null;
  blood_pressure_diastolic?: number | null;
  pulse_rate?: number | null;
  blood_glucose?: number | null;
  spo2_percentage?: number | null;
  temperature_f?: number | null;
  notes?: string | null;
  recorded_at: string;
  recorded_by_name?: string | null;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function MedicalRecordsContent() {
  const { user, isLoading: authLoading, isPlatformAdmin, permissions } = useAuth();
  const { showToast } = useToast();
  const searchParams = useSearchParams();
  const initialResidentId = searchParams.get("residentId") || "";

  const [residents, setResidents] = React.useState<ResidentOption[]>([]);
  const [selectedResidentId, setSelectedResidentId] = React.useState<string>(initialResidentId);
  const [records, setRecords] = React.useState<MedicalRecordRow[]>([]);
  const [prescriptions, setPrescriptions] = React.useState<PrescriptionRow[]>([]);
  const [observations, setObservations] = React.useState<ObservationRow[]>([]);
  const [tab, setTab] = React.useState<"history" | "prescriptions" | "vitals">("history");

  const [loadingResidents, setLoadingResidents] = React.useState(true);
  const [loadingClinical, setLoadingClinical] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");

  // New Consultation Modal
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const [diagnosis, setDiagnosis] = React.useState("");
  const [recordType, setRecordType] = React.useState("consultation");
  const [clinicalNotes, setClinicalNotes] = React.useState("");
  const [followUpDate, setFollowUpDate] = React.useState("");
  const [submittingRecord, setSubmittingRecord] = React.useState(false);

  // Record Vitals Modal
  const [isVitalsModalOpen, setIsVitalsModalOpen] = React.useState(false);
  const [bpSys, setBpSys] = React.useState("");
  const [bpDia, setBpDia] = React.useState("");
  const [pulse, setPulse] = React.useState("");
  const [spo2, setSpo2] = React.useState("");
  const [tempF, setTempF] = React.useState("");
  const [glucose, setGlucose] = React.useState("");
  const [vitalNotes, setVitalNotes] = React.useState("");
  const [submittingVitals, setSubmittingVitals] = React.useState(false);

  const canWriteClinical = Boolean(
    permissions.includes("medical:record:write") && !isPlatformAdmin
  );
  const canRecordVitals = Boolean(
    (permissions.includes("medical:vitals:create") ||
      permissions.includes("medical:record:write")) &&
      !isPlatformAdmin
  );

  const loadResidents = React.useCallback(async () => {
    setLoadingResidents(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/residents?limit=100");
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Unable to load residents");
      }
      const data = await res.json();
      const list: ResidentOption[] = Array.isArray(data.residents) ? data.residents : [];
      setResidents(list);
      if (list.length > 0) {
        setSelectedResidentId((prev) =>
          prev && list.some((r) => r.id === prev) ? prev : list[0].id
        );
      }
    } catch (e: any) {
      setErrorMsg(e.message || "Failed to load resident roster");
    } finally {
      setLoadingResidents(false);
    }
  }, []);

  const loadClinicalData = React.useCallback(async (residentId: string) => {
    if (!residentId) return;
    setLoadingClinical(true);
    setErrorMsg("");
    try {
      const [recRes, medRes, obsRes] = await Promise.all([
        fetch(`/api/medical/records?residentId=${encodeURIComponent(residentId)}`),
        fetch(`/api/medicines?residentId=${encodeURIComponent(residentId)}`),
        fetch(`/api/medical/observations?residentId=${encodeURIComponent(residentId)}`),
      ]);

      if (recRes.status === 403 || medRes.status === 403 || obsRes.status === 403) {
        setErrorMsg("Your active role does not have clinical record view access.");
        setRecords([]);
        setPrescriptions([]);
        setObservations([]);
        return;
      }

      const [recJson, medJson, obsJson] = await Promise.all([
        recRes.ok ? recRes.json() : { records: [] },
        medRes.ok ? medRes.json() : { prescriptions: [] },
        obsRes.ok ? obsRes.json() : { observations: [] },
      ]);

      setRecords(Array.isArray(recJson.records) ? recJson.records : []);
      setPrescriptions(Array.isArray(medJson.prescriptions) ? medJson.prescriptions : []);
      setObservations(Array.isArray(obsJson.observations) ? obsJson.observations : []);
    } catch (e: any) {
      setErrorMsg(e.message || "Unable to load clinical records");
    } finally {
      setLoadingClinical(false);
    }
  }, []);

  React.useEffect(() => {
    if (!authLoading && user && !isPlatformAdmin) {
      loadResidents();
    } else if (!authLoading && isPlatformAdmin) {
      setLoadingResidents(false);
    }
  }, [authLoading, user, isPlatformAdmin, loadResidents]);

  React.useEffect(() => {
    if (selectedResidentId && user && !isPlatformAdmin) {
      loadClinicalData(selectedResidentId);
    }
  }, [selectedResidentId, user, isPlatformAdmin, loadClinicalData]);

  const activeResident = React.useMemo(
    () => residents.find((r) => r.id === selectedResidentId) || null,
    [residents, selectedResidentId]
  );

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResidentId || !diagnosis.trim()) return;
    setSubmittingRecord(true);
    try {
      const res = await fetch("/api/medical/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          residentId: selectedResidentId,
          diagnosis: diagnosis.trim(),
          recordType,
          clinicalNotes: clinicalNotes.trim() || undefined,
          followUpDate: followUpDate || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save clinical record");
      showToast("Clinical record saved successfully", "success");
      setIsAddModalOpen(false);
      setDiagnosis("");
      setClinicalNotes("");
      setFollowUpDate("");
      await loadClinicalData(selectedResidentId);
    } catch (e: any) {
      showToast(e.message || "Error creating clinical record", "error");
    } finally {
      setSubmittingRecord(false);
    }
  };

  const handleSaveVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResidentId) return;
    setSubmittingVitals(true);
    try {
      const res = await fetch("/api/medical/observations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          residentId: selectedResidentId,
          bloodPressureSystolic: bpSys ? Number(bpSys) : null,
          bloodPressureDiastolic: bpDia ? Number(bpDia) : null,
          pulseRate: pulse ? Number(pulse) : null,
          spo2Percentage: spo2 ? Number(spo2) : null,
          temperatureF: tempF ? Number(tempF) : null,
          bloodGlucose: glucose ? Number(glucose) : null,
          notes: vitalNotes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to log vitals");
      showToast("Vitals observation recorded", "success");
      setIsVitalsModalOpen(false);
      setBpSys("");
      setBpDia("");
      setPulse("");
      setSpo2("");
      setTempF("");
      setGlucose("");
      setVitalNotes("");
      await loadClinicalData(selectedResidentId);
      setTab("vitals");
    } catch (e: any) {
      showToast(e.message || "Error saving vitals", "error");
    } finally {
      setSubmittingVitals(false);
    }
  };

  if (isPlatformAdmin) {
    return (
      <AppShell>
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-[#DCE4EA] dark:border-slate-800 shadow-card space-y-3">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <AlertCircle className="h-5 w-5" />
            <h2 className="text-base font-bold">Clinical Data Privacy Restriction</h2>
          </div>
          <p className="text-xs text-[#556B7A] dark:text-slate-400 leading-relaxed">
            Platform Owner accounts manage tenant onboarding, subscriptions, and platform metrics,
            and cannot view resident clinical records or prescriptions. Sign into an NGO clinical
            workspace to inspect resident charts.
          </p>
          <Link href="/platform/dashboard">
            <Button size="sm" variant="secondary">Return to Platform Console</Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-extrabold text-[#172B3A] dark:text-slate-100">
            Medical Records & Vitals
          </h1>
        </div>
        {/* Resident Picker Bar */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-[#DCE4EA] dark:border-slate-800 shadow-card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="resident-select" className="text-xs font-bold text-[#172B3A] dark:text-slate-200 flex items-center gap-1.5">
              <User className="h-4 w-4 text-[#168C83]" />
              Select Resident Chart
            </label>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => selectedResidentId && loadClinicalData(selectedResidentId)}
                disabled={loadingClinical || !selectedResidentId}
              >
                <RefreshCw className={`h-3.5 w-3.5 mr-1 ${loadingClinical ? "animate-spin" : ""}`} />
                Refresh
              </Button>
              {activeResident && (
                <Link href={`/residents/${activeResident.id}`}>
                  <Button variant="secondary" size="sm">
                    <ExternalLink className="h-3.5 w-3.5 mr-1" />
                    Full Profile
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {loadingResidents ? (
            <Skeleton className="h-10 w-full rounded-xl" />
          ) : residents.length === 0 ? (
            <div className="text-xs text-[#556B7A] dark:text-slate-400 py-2">
              No active residents found in your organization.
            </div>
          ) : (
            <select
              id="resident-select"
              value={selectedResidentId}
              onChange={(e) => setSelectedResidentId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-slate-950 border border-[#DCE4EA] dark:border-slate-800 text-sm font-medium text-[#172B3A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#168C83]/40"
            >
              {residents.map((res) => (
                <option key={res.id} value={res.id}>
                  {res.full_name} ({res.resident_number}) {res.room_number ? `— Room ${res.room_number}` : ""}
                </option>
              ))}
            </select>
          )}
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-[#DC3545]/10 border border-[#DC3545]/25 text-xs text-[#DC3545] flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Active Resident Header */}
        {activeResident && (
          <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-[#DCE4EA] dark:border-slate-800 shadow-card">
            <div className="h-14 w-14 rounded-2xl bg-[#123B4A] text-white flex items-center justify-center font-bold text-lg shrink-0">
              {getInitials(activeResident.full_name)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-[#172B3A] dark:text-slate-100 truncate">
                  {activeResident.full_name}
                </h2>
                <Badge variant="success" className="text-[10px]">
                  {activeResident.resident_number}
                </Badge>
              </div>
              <p className="text-xs text-[#556B7A] dark:text-slate-400 mt-0.5">
                {activeResident.age_estimate ? `Age ${activeResident.age_estimate} yrs` : "Age recorded"}
                {activeResident.gender ? ` • ${activeResident.gender}` : ""}
                {activeResident.room_number ? ` • Room ${activeResident.room_number}` : ""}
                {activeResident.bed_code ? ` (${activeResident.bed_code})` : ""}
              </p>
            </div>
          </div>
        )}

        {/* Quick Clinical Action Bar */}
        {activeResident && (canWriteClinical || canRecordVitals) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {canWriteClinical && (
              <Button
                onClick={() => setIsAddModalOpen(true)}
                size="lg"
                className="w-full rounded-2xl font-bold flex items-center justify-center gap-2"
              >
                <Plus className="h-4 w-4" />
                <span>Add Consultation / Diagnosis</span>
              </Button>
            )}
            {canRecordVitals && (
              <Button
                variant="secondary"
                onClick={() => setIsVitalsModalOpen(true)}
                size="lg"
                className="w-full rounded-2xl font-bold flex items-center justify-center gap-2"
              >
                <Activity className="h-4 w-4" />
                <span>Record Clinical Vitals</span>
              </Button>
            )}
          </div>
        )}

        {/* Section Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-white dark:bg-slate-900 border border-[#DCE4EA] dark:border-slate-800">
          {(
            [
              { id: "history", label: `Consultations (${records.length})` },
              { id: "prescriptions", label: `Medicines (${prescriptions.length})` },
              { id: "vitals", label: `Vitals (${observations.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`py-2 px-2 rounded-xl text-xs font-bold transition-all ${
                tab === t.id
                  ? "bg-[#123B4A] text-white shadow-soft"
                  : "text-[#556B7A] dark:text-slate-400 hover:text-[#172B3A] dark:hover:text-slate-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loadingClinical ? (
          <div className="space-y-2.5">
            <Skeleton className="h-20 w-full rounded-2xl" />
            <Skeleton className="h-20 w-full rounded-2xl" />
          </div>
        ) : (
          <>
            {/* Tab 1: Medical Consultations */}
            {tab === "history" && (
              <div className="space-y-2.5">
                {records.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-[#DCE4EA] dark:border-slate-800 text-center space-y-2">
                    <Stethoscope className="h-7 w-7 text-[#556B7A] mx-auto" />
                    <p className="text-xs font-semibold text-[#172B3A] dark:text-slate-200">
                      No medical consultations recorded yet
                    </p>
                    <p className="text-[11px] text-[#556B7A] dark:text-slate-400">
                      Doctor diagnoses and follow-up plans appear here automatically.
                    </p>
                  </div>
                ) : (
                  records.map((rec) => (
                    <div
                      key={rec.id}
                      className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-[#DCE4EA] dark:border-slate-800 shadow-card space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <FileHeart className="h-4 w-4 text-[#168C83] shrink-0" />
                          <h4 className="text-sm font-bold text-[#172B3A] dark:text-slate-100">
                            {rec.diagnosis}
                          </h4>
                        </div>
                        <Badge variant="secondary" className="text-[10px] capitalize shrink-0">
                          {rec.record_type.replace(/_/g, " ")}
                        </Badge>
                      </div>
                      {rec.clinical_notes && (
                        <p className="text-xs text-[#556B7A] dark:text-slate-300 leading-relaxed">
                          {rec.clinical_notes}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#556B7A] dark:text-slate-400 pt-1">
                        <span>
                          Date: {new Date(rec.record_date).toLocaleDateString()}
                        </span>
                        {rec.doctor_name && <span>• Physician: {rec.doctor_name}</span>}
                        {rec.follow_up_date && (
                          <span className="inline-flex items-center gap-1 text-[#168C83] font-semibold">
                            <Calendar className="h-3 w-3" />
                            Follow-up: {new Date(rec.follow_up_date).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Tab 2: Prescriptions */}
            {tab === "prescriptions" && (
              <div className="space-y-2.5">
                {prescriptions.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-[#DCE4EA] dark:border-slate-800 text-center space-y-2">
                    <Pill className="h-7 w-7 text-[#556B7A] mx-auto" />
                    <p className="text-xs font-semibold text-[#172B3A] dark:text-slate-200">
                      No prescriptions found for this resident
                    </p>
                    <Link href="/medicines" className="inline-block">
                      <Button size="sm" variant="outline">Open Medicine Schedule</Button>
                    </Link>
                  </div>
                ) : (
                  prescriptions.map((rx) => (
                    <div
                      key={rx.id}
                      className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-[#DCE4EA] dark:border-slate-800 shadow-card flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold text-[#172B3A] dark:text-slate-100">
                          {rx.medicine_name} {rx.dosage ? `— ${rx.dosage}` : ""}
                        </h4>
                        <p className="text-xs text-[#556B7A] dark:text-slate-400">
                          {[rx.frequency, rx.route, rx.prescriber_name ? `Dr. ${rx.prescriber_name}` : null]
                            .filter(Boolean)
                            .join(" • ")}
                        </p>
                        {rx.instructions && (
                          <p className="text-[11px] text-[#556B7A] dark:text-slate-300">
                            {rx.instructions}
                          </p>
                        )}
                      </div>
                      <Badge variant={rx.is_active ? "success" : "secondary"}>
                        {rx.is_active ? "Active" : "Completed"}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Tab 3: Vitals */}
            {tab === "vitals" && (
              <div className="space-y-2.5">
                {observations.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-[#DCE4EA] dark:border-slate-800 text-center space-y-2">
                    <Activity className="h-7 w-7 text-[#556B7A] mx-auto" />
                    <p className="text-xs font-semibold text-[#172B3A] dark:text-slate-200">
                      No vital observations logged yet
                    </p>
                  </div>
                ) : (
                  observations.map((obs) => (
                    <div
                      key={obs.id}
                      className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-[#DCE4EA] dark:border-slate-800 shadow-card space-y-2"
                    >
                      <div className="flex flex-wrap gap-2 text-xs">
                        {obs.blood_pressure_systolic != null && obs.blood_pressure_diastolic != null && (
                          <Badge variant="default">
                            BP: {obs.blood_pressure_systolic}/{obs.blood_pressure_diastolic} mmHg
                          </Badge>
                        )}
                        {obs.pulse_rate != null && (
                          <Badge variant="secondary">Pulse: {obs.pulse_rate} bpm</Badge>
                        )}
                        {obs.spo2_percentage != null && (
                          <Badge variant={obs.spo2_percentage < 94 ? "danger" : "success"}>
                            SpO2: {obs.spo2_percentage}%
                          </Badge>
                        )}
                        {obs.temperature_f != null && (
                          <Badge variant={obs.temperature_f >= 100.4 ? "warning" : "secondary"}>
                            Temp: {obs.temperature_f}°F
                          </Badge>
                        )}
                        {obs.blood_glucose != null && (
                          <Badge variant="secondary">Glucose: {obs.blood_glucose} mg/dL</Badge>
                        )}
                      </div>
                      {obs.notes && (
                        <p className="text-xs text-[#556B7A] dark:text-slate-300">{obs.notes}</p>
                      )}
                      <p className="text-[11px] text-[#556B7A] dark:text-slate-400">
                        {new Date(obs.recorded_at).toLocaleString()}
                        {obs.recorded_by_name ? ` • Recorded by ${obs.recorded_by_name}` : ""}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal: Add Medical Record */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Clinical Record"
        description={
          activeResident
            ? `Recording consultation for ${activeResident.full_name} (${activeResident.resident_number})`
            : undefined
        }
      >
        <form onSubmit={handleSaveRecord} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-[#172B3A] dark:text-slate-200 mb-1">
              Diagnosis / Condition *
            </label>
            <input
              required
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="e.g., Essential Hypertension Review"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-slate-950 border border-[#DCE4EA] dark:border-slate-800 text-sm text-[#172B3A] dark:text-slate-100"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#172B3A] dark:text-slate-200 mb-1">
                Record Type
              </label>
              <select
                value={recordType}
                onChange={(e) => setRecordType(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-slate-950 border border-[#DCE4EA] dark:border-slate-800 text-sm text-[#172B3A] dark:text-slate-100"
              >
                <option value="consultation">Consultation</option>
                <option value="diagnosis">Diagnosis</option>
                <option value="follow_up">Follow-up Review</option>
                <option value="emergency">Emergency Note</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#172B3A] dark:text-slate-200 mb-1">
                Follow-up Date (Optional)
              </label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-slate-950 border border-[#DCE4EA] dark:border-slate-800 text-sm text-[#172B3A] dark:text-slate-100"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-[#172B3A] dark:text-slate-200 mb-1">
              Clinical Notes
            </label>
            <textarea
              rows={3}
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              placeholder="Symptoms, examination summary, and care guidance..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-slate-950 border border-[#DCE4EA] dark:border-slate-800 text-sm text-[#172B3A] dark:text-slate-100"
            />
          </div>
          <Button type="submit" disabled={submittingRecord} className="w-full rounded-xl">
            {submittingRecord ? "Saving Record..." : "Save Clinical Record"}
          </Button>
        </form>
      </Modal>

      {/* Modal: Record Vitals */}
      <Modal
        isOpen={isVitalsModalOpen}
        onClose={() => setIsVitalsModalOpen(false)}
        title="Record Clinical Vitals"
        description={
          activeResident
            ? `Logging vitals for ${activeResident.full_name} (${activeResident.resident_number})`
            : undefined
        }
      >
        <form onSubmit={handleSaveVitals} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Systolic BP (mmHg)</label>
              <input
                type="number"
                value={bpSys}
                onChange={(e) => setBpSys(e.target.value)}
                placeholder="120"
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FA] dark:bg-slate-950 border border-[#DCE4EA] dark:border-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Diastolic BP (mmHg)</label>
              <input
                type="number"
                value={bpDia}
                onChange={(e) => setBpDia(e.target.value)}
                placeholder="80"
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FA] dark:bg-slate-950 border border-[#DCE4EA] dark:border-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Pulse (bpm)</label>
              <input
                type="number"
                value={pulse}
                onChange={(e) => setPulse(e.target.value)}
                placeholder="76"
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FA] dark:bg-slate-950 border border-[#DCE4EA] dark:border-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">SpO2 (%)</label>
              <input
                type="number"
                value={spo2}
                onChange={(e) => setSpo2(e.target.value)}
                placeholder="98"
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FA] dark:bg-slate-950 border border-[#DCE4EA] dark:border-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Temp (°F)</label>
              <input
                type="number"
                step="0.1"
                value={tempF}
                onChange={(e) => setTempF(e.target.value)}
                placeholder="98.6"
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FA] dark:bg-slate-950 border border-[#DCE4EA] dark:border-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Blood Glucose (mg/dL)</label>
              <input
                type="number"
                value={glucose}
                onChange={(e) => setGlucose(e.target.value)}
                placeholder="105"
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FA] dark:bg-slate-950 border border-[#DCE4EA] dark:border-slate-800 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Observation Notes</label>
            <textarea
              rows={2}
              value={vitalNotes}
              onChange={(e) => setVitalNotes(e.target.value)}
              placeholder="Resident resting comfortably..."
              className="w-full px-3 py-2 rounded-xl bg-[#F5F7FA] dark:bg-slate-950 border border-[#DCE4EA] dark:border-slate-800 text-sm"
            />
          </div>
          <Button type="submit" disabled={submittingVitals} className="w-full rounded-xl">
            {submittingVitals ? "Recording..." : "Save Vitals"}
          </Button>
        </form>
      </Modal>
    </AppShell>
  );
}

export default function MedicalRecordsPage() {
  return (
    <React.Suspense
      fallback={
        <AppShell>
          <div className="space-y-3">
            <Skeleton className="h-14 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
        </AppShell>
      }
    >
      <MedicalRecordsContent />
    </React.Suspense>
  );
}
