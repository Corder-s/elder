"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  UploadCloud,
  Sparkles,
  LogOut,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

export default function ApplicationStatusPage() {
  const router = useRouter();
  const { isLoading, isAuthenticated, isPlatformAdmin, refreshSession, logout } = useAuth();
  const [applications, setApplications] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState("starter");
  const [provisioningId, setProvisioningId] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ngo-applications", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setApplications(data.applications || []);
        setPlans(data.plans || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace("/login?redirect=/application-status");
      return;
    }
    if (isPlatformAdmin) {
      router.replace("/platform/overview");
      return;
    }
    loadApplications();
  }, [isLoading, isAuthenticated, isPlatformAdmin, router, loadApplications]);

  const handleProvision = async (applicationId: string) => {
    setError(null);
    setMsg(null);
    setProvisioningId(applicationId);
    try {
      const res = await fetch(`/api/ngo-applications/${applicationId}/provision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planSlug: selectedPlan }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to provision workspace");
        return;
      }
      await refreshSession();
      router.replace(data.redirectTo || "/setup");
    } catch {
      setError("Network error while provisioning workspace.");
    } finally {
      setProvisioningId(null);
    }
  };

  const handleAdditionalUpload = async (applicationId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingId(applicationId);
    try {
      const fd = new FormData();
      fd.append("documentType", "registration_certificate");
      fd.append("file", file);
      const res = await fetch(`/api/ngo-applications/${applicationId}/documents`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Failed to upload additional document");
      else {
        setMsg("Additional document uploaded and application re-submitted for review.");
        await loadApplications();
      }
    } finally {
      setUploadingId(null);
      e.target.value = "";
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] px-4 py-6 max-w-xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <Link href="/welcome" className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white border border-[#DCE4EA] text-[#172B3A]">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex items-center gap-2">
          <button onClick={loadApplications} className="p-2 rounded-xl bg-white border border-[#DCE4EA] text-[#123B4A]">
            <RefreshCw className="h-4 w-4" />
          </button>
          <button onClick={() => logout()} className="p-2 rounded-xl bg-white border border-[#DCE4EA] text-[#E11D48]">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div>
        <h1 className="text-xl font-black text-[#172B3A]">NGO Application Status</h1>
        <p className="text-xs text-[#556B7A]">
          Track verification review, upload requested documents, and activate your isolated NGO workspace once approved.
        </p>
      </div>

      {error && <div className="p-3 rounded-2xl bg-[#FFE4E6] text-[#E11D48] text-xs font-semibold">{error}</div>}
      {msg && <div className="p-3 rounded-2xl bg-[#DCFCE7] text-[#16A34A] text-xs font-semibold">{msg}</div>}

      {loading ? (
        <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] text-center text-xs text-[#556B7A]">
          Loading applications...
        </div>
      ) : applications.length === 0 ? (
        <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] text-center space-y-4">
          <p className="text-xs text-[#556B7A]">You have not submitted an NGO onboarding application yet.</p>
          <Link href="/ngo-application" className="block">
            <Button className="w-full rounded-2xl bg-[#123B4A] text-white font-bold text-xs">
              Register Your Existing NGO
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div key={app.id} className="p-5 rounded-3xl bg-white border border-[#DCE4EA] shadow-card space-y-4 text-xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-black text-[#172B3A]">{app.ngo_name}</h2>
                  <p className="text-[11px] text-[#556B7A]">
                    Slug: <code>{app.ngo_slug}</code> • Reg: {app.registration_number}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    app.status === "approved" || app.status === "provisioned"
                      ? "bg-[#DCFCE7] text-[#16A34A]"
                      : app.status === "rejected"
                      ? "bg-[#FFE4E6] text-[#E11D48]"
                      : "bg-[#FEF3C7] text-[#D97706]"
                  }`}
                >
                  {app.status.replace(/_/g, " ")}
                </span>
              </div>

              {app.review_notes && (
                <div className="p-3 rounded-2xl bg-[#F5F7FA] border border-[#DCE4EA]">
                  <p className="font-bold text-[#172B3A]">Reviewer Notes:</p>
                  <p className="text-[#556B7A]">{app.review_notes}</p>
                </div>
              )}

              {app.status === "info_requested" && (
                <div className="p-3.5 rounded-2xl bg-[#FEF3C7]/60 border border-[#FDE68A] space-y-2">
                  <div className="flex items-center gap-1.5 font-bold text-[#92400E]">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Additional Information Requested</span>
                  </div>
                  <p className="text-[#78350F]">{app.requested_info_message || "Please upload updated verification proof."}</p>
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-[#F59E0B] font-bold text-[#92400E] cursor-pointer">
                    <UploadCloud className="h-4 w-4" />
                    <span>{uploadingId === app.id ? "Uploading..." : "Upload Additional Document"}</span>
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(e) => handleAdditionalUpload(app.id, e)} />
                  </label>
                </div>
              )}

              {app.status === "rejected" && (
                <div className="p-3 rounded-2xl bg-[#FFE4E6]/60 text-[#9F1239] flex items-center gap-2">
                  <XCircle className="h-4 w-4 shrink-0" />
                  <span>This application was rejected. Review the notes above or submit a new application with valid documentation.</span>
                </div>
              )}

              {(app.status === "submitted" || app.status === "under_review") && (
                <div className="p-3 rounded-2xl bg-[#E6F4F3]/60 text-[#4C1D95] flex items-center gap-2">
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>Under review by Platform Governance. You will be able to select a trial/plan once verified.</span>
                </div>
              )}

              {app.status === "approved" && (
                <div className="p-4 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] space-y-3">
                  <div className="flex items-center gap-2 font-bold text-[#065F46]">
                    <Sparkles className="h-4 w-4" />
                    <span>Application Approved! Select Your Trial or Subscription Plan</span>
                  </div>
                  <select
                    value={selectedPlan}
                    onChange={(e) => setSelectedPlan(e.target.value)}
                    className="w-full h-10 rounded-xl border border-[#A7F3D0] bg-white px-3 font-semibold text-[#172B3A]"
                  >
                    {plans.length > 0 ? (
                      plans.map((p) => (
                        <option key={p.slug} value={p.slug}>
                          {p.name} — ₹{p.price_monthly_inr}/mo (14-Day Free Trial, up to {p.resident_limit} residents)
                        </option>
                      ))
                    ) : (
                      <option value="starter">Starter Plan (14-Day Free Trial)</option>
                    )}
                  </select>
                  <Button
                    disabled={provisioningId === app.id}
                    onClick={() => handleProvision(app.id)}
                    className="w-full h-11 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs"
                  >
                    {provisioningId === app.id
                      ? "Provisioning Isolated Workspace..."
                      : "Activate Trial & Enter Setup Wizard →"}
                  </Button>
                </div>
              )}

              {app.status === "provisioned" && (
                <div className="p-4 rounded-2xl bg-[#E6F4F3] border border-[#DDD6FE] space-y-2.5">
                  <div className="flex items-center gap-2 font-bold text-[#0E2E3A]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Workspace Provisioned!</span>
                  </div>
                  <Button
                    disabled={provisioningId === app.id}
                    onClick={() => handleProvision(app.id)}
                    className="w-full h-10 rounded-2xl bg-[#123B4A] text-white font-bold text-xs"
                  >
                    Enter NGO Workspace Setup →
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
