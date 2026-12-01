"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  LogOut,
  RefreshCw,
  Sparkles,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { BotanicalWavesBackdrop } from "@/components/illustrations/HealthcareIllustrations";
import {
  AnimatedButton,
  AnimatedCard,
  SkeletonLoader,
} from "@/components/motion/MotionPrimitives";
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
    <div className="relative min-h-screen bg-[#F5FCFD] dark:bg-[#081A23] px-4 py-6 overflow-x-hidden select-none">
      <BotanicalWavesBackdrop />

      <div className="relative z-10 max-w-xl mx-auto space-y-5 pb-8">
        <div className="flex items-center justify-between">
          <Link
            href="/welcome"
            aria-label="Back to welcome"
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] text-[#102B3B] dark:text-[#EBF9FA] shadow-card"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <Logo size="sm" showText={true} />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadApplications}
              aria-label="Refresh status"
              className="h-10 w-10 rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] text-[#008C95] dark:text-[#10BDB9] flex items-center justify-center shadow-card"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={() => logout()}
              aria-label="Sign Out"
              className="h-10 w-10 rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] text-[#EF5350] flex items-center justify-center shadow-card"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <h1 className="text-xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
            NGO Application Status
          </h1>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2]">
            Track governance review, upload requested documents, and provision your isolated NGO workspace once approved.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-[#EF5350]/12 border border-[#EF5350]/40 text-[#C62828] dark:text-[#FF8A80] text-xs font-semibold">
            {error}
          </div>
        )}
        {msg && (
          <div className="p-3.5 rounded-2xl bg-[#4DBD75]/15 border border-[#4DBD75]/40 text-[#227D44] dark:text-[#7CE0A0] text-xs font-semibold">
            {msg}
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            <SkeletonLoader className="h-32 w-full rounded-3xl" />
            <SkeletonLoader className="h-24 w-full rounded-3xl" />
          </div>
        ) : applications.length === 0 ? (
          <AnimatedCard className="p-6 text-center space-y-4">
            <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2]">
              You have not submitted an NGO onboarding application yet.
            </p>
            <Link href="/ngo-application" className="block">
              <AnimatedButton variant="gradient" size="lg" className="w-full text-xs">
                <span>Register Your Existing NGO</span>
                <ArrowRight className="h-4 w-4" />
              </AnimatedButton>
            </Link>
          </AnimatedCard>
        ) : (
          <div className="space-y-4">
            {applications.map((app, idx) => (
              <AnimatedCard key={app.id} index={idx} className="p-5 space-y-4 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-black text-[#102B3B] dark:text-[#EBF9FA]">
                      {app.ngo_name}
                    </h2>
                    <p className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">
                      Slug: <code>{app.ngo_slug}</code> • Reg: {app.registration_number}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                      app.status === "approved" || app.status === "provisioned"
                        ? "bg-[#4DBD75]/15 text-[#227D44] dark:text-[#7CE0A0]"
                        : app.status === "rejected"
                        ? "bg-[#EF5350]/15 text-[#C62828] dark:text-[#FF8A80]"
                        : "bg-[#FFB52E]/20 text-[#9B6300] dark:text-[#FFD27D]"
                    }`}
                  >
                    {app.status.replace(/_/g, " ")}
                  </span>
                </div>

                {app.review_notes && (
                  <div className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] border border-[#CBEAEC] dark:border-[#173B4B]">
                    <p className="font-bold text-[#102B3B] dark:text-[#EBF9FA]">Reviewer Notes:</p>
                    <p className="text-[#4F6B7A] dark:text-[#8EB7C2] mt-0.5">{app.review_notes}</p>
                  </div>
                )}

                {app.status === "info_requested" && (
                  <div className="p-3.5 rounded-2xl bg-[#FFB52E]/15 border border-[#FFB52E]/40 space-y-2">
                    <div className="flex items-center gap-1.5 font-extrabold text-[#9B6300] dark:text-[#FFD27D]">
                      <AlertTriangle className="h-4 w-4" />
                      <span>Additional Information Requested</span>
                    </div>
                    <p className="text-[#78350F] dark:text-[#FFD27D]/90">
                      {app.requested_info_message || "Please upload updated verification proof."}
                    </p>
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#0E2530] border border-[#FFB52E] font-bold text-[#9B6300] dark:text-[#FFD27D] cursor-pointer">
                      <UploadCloud className="h-4 w-4" />
                      <span>{uploadingId === app.id ? "Uploading..." : "Upload Additional Document"}</span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="hidden"
                        onChange={(e) => handleAdditionalUpload(app.id, e)}
                      />
                    </label>
                  </div>
                )}

                {app.status === "rejected" && (
                  <div className="p-3 rounded-2xl bg-[#EF5350]/12 text-[#C62828] dark:text-[#FF8A80] flex items-center gap-2">
                    <XCircle className="h-4 w-4 shrink-0" />
                    <span>
                      This application was rejected. Review the notes above or submit a new application with valid documentation.
                    </span>
                  </div>
                )}

                {(app.status === "submitted" || app.status === "under_review") && (
                  <div className="p-3 rounded-2xl bg-[#DDF7F8] dark:bg-[#123341] text-[#006C78] dark:text-[#10BDB9] flex items-center gap-2 font-semibold">
                    <Clock className="h-4 w-4 shrink-0" />
                    <span>
                      Under review by Platform Governance. Plan selection unlocks automatically once approved.
                    </span>
                  </div>
                )}

                {app.status === "approved" && (
                  <div className="p-4 rounded-2xl bg-[#4DBD75]/12 border border-[#4DBD75]/40 space-y-3">
                    <div className="flex items-center gap-2 font-extrabold text-[#227D44] dark:text-[#7CE0A0]">
                      <Sparkles className="h-4 w-4" />
                      <span>Application Approved! Select Your Trial or Subscription Plan</span>
                    </div>
                    <select
                      value={selectedPlan}
                      onChange={(e) => setSelectedPlan(e.target.value)}
                      className="w-full h-11 rounded-2xl border border-[#4DBD75]/40 bg-white dark:bg-[#0E2530] px-3.5 font-bold text-[#102B3B] dark:text-[#EBF9FA]"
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
                    <AnimatedButton
                      variant="gradient"
                      size="lg"
                      loading={provisioningId === app.id}
                      onClick={() => handleProvision(app.id)}
                      className="w-full text-xs"
                    >
                      <span>
                        {provisioningId === app.id
                          ? "Provisioning Isolated Workspace..."
                          : "Activate Trial & Enter Setup Wizard"}
                      </span>
                      {provisioningId !== app.id && <ArrowRight className="h-4 w-4" />}
                    </AnimatedButton>
                  </div>
                )}

                {app.status === "provisioned" && (
                  <div className="p-4 rounded-2xl bg-[#DDF7F8] dark:bg-[#123341] border border-[#10BDB9]/40 space-y-2.5">
                    <div className="flex items-center gap-2 font-extrabold text-[#006C78] dark:text-[#10BDB9]">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Workspace Provisioned!</span>
                    </div>
                    <AnimatedButton
                      variant="gradient"
                      size="md"
                      loading={provisioningId === app.id}
                      onClick={() => handleProvision(app.id)}
                      className="w-full rounded-2xl text-xs"
                    >
                      <span>Enter NGO Workspace Setup</span>
                      <ArrowRight className="h-4 w-4" />
                    </AnimatedButton>
                  </div>
                )}
              </AnimatedCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
