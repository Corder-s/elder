"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  FileCheck2,
  LogOut,
  UploadCloud,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import {
  BotanicalWavesBackdrop,
  NgoCareWorkspaceIllustration,
} from "@/components/illustrations/HealthcareIllustrations";
import {
  AnimatedButton,
  AnimatedProgress,
  SuccessCheckmark,
} from "@/components/motion/MotionPrimitives";
import { useAuth } from "@/context/AuthContext";
import { MOTION_EASING } from "@/lib/motion";

const DOC_TYPES = [
  { id: "registration_certificate", label: "NGO Registration / Trust Deed Certificate *" },
  { id: "authorized_signatory_id", label: "Authorized Representative ID Proof *" },
  { id: "tax_80g_certificate", label: "80G / 12A Certificate (Optional)" },
  { id: "darpan_certificate", label: "NGO Darpan Registration (Optional)" },
];

export default function NgoApplicationPage() {
  const router = useRouter();
  const { isLoading, isAuthenticated, isPlatformAdmin, user, logout } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedDocs, setUploadedDocs] = useState<any[]>([]);
  const [selectedDocType, setSelectedDocType] = useState(DOC_TYPES[0].id);

  const [form, setForm] = useState({
    ngoName: "",
    ngoSlug: "",
    registrationNumber: "",
    taxExempt80gNumber: "",
    darpanId: "",
    officialEmail: "",
    officialPhone: "",
    addressLine1: "",
    city: "",
    state: "",
    postalCode: "",
    representativeName: "",
    representativeDesignation: "Authorized Trustee",
    capacityEstimate: "40",
  });

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace("/login?redirect=/ngo-application");
      return;
    }
    if (isPlatformAdmin) {
      router.replace("/platform/overview");
      return;
    }
    if (user?.displayName && !form.representativeName) {
      setForm((prev) => ({
        ...prev,
        representativeName: user.displayName,
        officialEmail: prev.officialEmail || user.email || "",
      }));
    }
  }, [isLoading, isAuthenticated, isPlatformAdmin, user, router, form.representativeName]);

  const handleNameChange = (val: string) => {
    const clean = val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 40);
    setForm((prev) => ({
      ...prev,
      ngoName: val,
      ngoSlug: prev.ngoSlug ? prev.ngoSlug : clean,
    }));
  };

  const handleCreateApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/ngo-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to submit NGO application");
        return;
      }
      setApplicationId(data.application.id);
      setStep(2);
    } catch {
      setError("Network error submitting NGO application.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !applicationId) return;
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("documentType", selectedDocType);
      fd.append("file", file);
      const res = await fetch(`/api/ngo-applications/${applicationId}/documents`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Document upload failed");
        return;
      }
      setUploadedDocs((prev) => [data.document, ...prev]);
    } catch {
      setError("Network error while uploading verification document.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F5FCFD] dark:bg-[#081A23] flex items-center justify-center p-6 text-xs font-bold text-[#008C95]">
        Checking authentication...
      </div>
    );
  }

  const inputClass =
    "h-11 rounded-2xl border border-[#CBEAEC] dark:border-[#173B4B] bg-[#F5FCFD] dark:bg-[#123341] px-3.5 text-xs font-medium text-[#102B3B] dark:text-[#EBF9FA] placeholder:text-[#4F6B7A]/65 focus:outline-none focus:ring-2 focus:ring-[#10BDB9]/40 focus:border-[#008C95]";

  return (
    <div className="relative min-h-screen bg-[#F5FCFD] dark:bg-[#081A23] px-4 py-6 overflow-x-hidden select-none">
      <BotanicalWavesBackdrop />

      <div className="relative z-10 max-w-xl mx-auto space-y-5 pb-8">
        {/* Top Bar */}
        <div className="flex items-center justify-between">
          <Link
            href="/application-status"
            aria-label="Back to application status"
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] text-[#102B3B] dark:text-[#EBF9FA] shadow-card"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <Logo size="sm" showText={true} />
          <button
            type="button"
            onClick={() => logout()}
            className="h-10 w-10 rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] text-[#EF5350] flex items-center justify-center shadow-card"
            title="Sign Out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>

        {/* Hero & Animated Multi-Step Progress */}
        <div className="text-center space-y-3">
          <NgoCareWorkspaceIllustration />
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-[#DDF7F8] dark:bg-[#123341] text-[#006C78] dark:text-[#10BDB9] text-[10px] font-extrabold uppercase tracking-wider mb-1.5">
              NGO Onboarding • Step {step} of 3
            </span>
            <h1 className="text-xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
              Register Your Existing NGO
            </h1>
            <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] mt-1 max-w-md mx-auto">
              Submit your organization registration details and verification documents for Platform Governance approval.
            </p>
          </div>
          <AnimatedProgress value={step} max={3} className="max-w-xs mx-auto" />
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-3.5 rounded-2xl bg-[#EF5350]/12 border border-[#EF5350]/40 text-[#C62828] dark:text-[#FF8A80] text-xs font-semibold flex items-start gap-2"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.form
              key="step-1"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.25, ease: MOTION_EASING.smooth }}
              onSubmit={handleCreateApplication}
              className="p-5 sm:p-6 rounded-[28px] bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] shadow-soft space-y-4 text-xs"
            >
              <div className="flex items-center gap-2 font-black text-[#102B3B] dark:text-[#EBF9FA] text-sm">
                <Building2 className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" />
                <span>Organization &amp; Representative Details</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  required
                  placeholder="NGO / Old Age Home Legal Name *"
                  value={form.ngoName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className={`${inputClass} sm:col-span-2`}
                />
                <input
                  required
                  placeholder="Workspace Slug (e.g. sri-seva) *"
                  value={form.ngoSlug}
                  onChange={(e) =>
                    setForm({ ...form, ngoSlug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })
                  }
                  className={inputClass}
                />
                <input
                  required
                  placeholder="Trust / Society Reg. Number *"
                  value={form.registrationNumber}
                  onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
                  className={inputClass}
                />
                <input
                  placeholder="80G Certificate Number (Optional)"
                  value={form.taxExempt80gNumber}
                  onChange={(e) => setForm({ ...form, taxExempt80gNumber: e.target.value })}
                  className={inputClass}
                />
                <input
                  placeholder="NGO Darpan ID (Optional)"
                  value={form.darpanId}
                  onChange={(e) => setForm({ ...form, darpanId: e.target.value })}
                  className={inputClass}
                />
                <input
                  required
                  type="email"
                  placeholder="Official Organization Email *"
                  value={form.officialEmail}
                  onChange={(e) => setForm({ ...form, officialEmail: e.target.value })}
                  className={inputClass}
                />
                <input
                  required
                  placeholder="Official Phone Number *"
                  value={form.officialPhone}
                  onChange={(e) => setForm({ ...form, officialPhone: e.target.value })}
                  className={inputClass}
                />
                <input
                  required
                  placeholder="Registered Street Address *"
                  value={form.addressLine1}
                  onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
                  className={`${inputClass} sm:col-span-2`}
                />
                <input
                  required
                  placeholder="City *"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className={inputClass}
                />
                <input
                  required
                  placeholder="State *"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className={inputClass}
                />
                <input
                  required
                  placeholder="Authorized Representative Name *"
                  value={form.representativeName}
                  onChange={(e) => setForm({ ...form, representativeName: e.target.value })}
                  className={inputClass}
                />
                <input
                  placeholder="Representative Designation"
                  value={form.representativeDesignation}
                  onChange={(e) => setForm({ ...form, representativeDesignation: e.target.value })}
                  className={inputClass}
                />
              </div>

              <AnimatedButton type="submit" variant="gradient" size="lg" loading={submitting} className="w-full text-xs">
                <span>{submitting ? "Saving Application..." : "Continue to Document Verification"}</span>
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </AnimatedButton>
            </motion.form>
          )}

          {step === 2 && applicationId && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.25, ease: MOTION_EASING.smooth }}
              className="p-5 sm:p-6 rounded-[28px] bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] shadow-soft space-y-4 text-xs"
            >
              <div className="flex items-center gap-2 font-black text-[#102B3B] dark:text-[#EBF9FA] text-sm">
                <UploadCloud className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" />
                <span>Upload Verification Documents (PDF / JPG / PNG)</span>
              </div>

              <select
                value={selectedDocType}
                onChange={(e) => setSelectedDocType(e.target.value)}
                className={`${inputClass} w-full font-bold`}
              >
                {DOC_TYPES.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>

              <label className="block p-6 rounded-3xl border-2 border-dashed border-[#10BDB9]/50 bg-[#F5FCFD] dark:bg-[#123341] text-center cursor-pointer hover:border-[#008C95] transition-colors">
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="hidden"
                />
                <UploadCloud className="h-7 w-7 text-[#008C95] dark:text-[#10BDB9] mx-auto mb-1.5" />
                <span className="font-extrabold text-[#102B3B] dark:text-[#EBF9FA] block">
                  {uploading ? "Verifying & Uploading..." : "Tap to select verification file"}
                </span>
                <span className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">
                  Max 10 MB • Verified via SHA-256 &amp; file signature check
                </span>
              </label>

              {uploadedDocs.length > 0 && (
                <div className="space-y-2">
                  <p className="font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
                    Uploaded Documents ({uploadedDocs.length})
                  </p>
                  {uploadedDocs.map((doc) => (
                    <div
                      key={doc.id}
                      className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] border border-[#CBEAEC] dark:border-[#173B4B] flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileCheck2 className="h-4 w-4 text-[#4DBD75] shrink-0" />
                        <div className="min-w-0">
                          <p className="font-bold text-[#102B3B] dark:text-[#EBF9FA] truncate">
                            {doc.file_name}
                          </p>
                          <p className="text-[10px] text-[#4F6B7A] dark:text-[#8EB7C2] uppercase">
                            {doc.document_type.replace(/_/g, " ")}
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-[#FFB52E] uppercase shrink-0">
                        {doc.verification_status}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <AnimatedButton
                variant="gradient"
                size="lg"
                onClick={() => setStep(3)}
                disabled={uploadedDocs.length === 0}
                className="w-full text-xs"
              >
                <span>Submit Application for Review</span>
                <ArrowRight className="h-4 w-4" />
              </AnimatedButton>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, ease: MOTION_EASING.smooth }}
              className="p-6 rounded-[28px] bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] shadow-soft text-center space-y-4"
            >
              <SuccessCheckmark size={60} />
              <h2 className="text-lg font-black text-[#102B3B] dark:text-[#EBF9FA]">
                NGO Application Submitted
              </h2>
              <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] leading-relaxed">
                Your existing NGO details and verification documents are now in the Platform Governance review queue. Once approved, select your trial/subscription plan to auto-provision your isolated workspace.
              </p>
              <Link href="/application-status" className="block">
                <AnimatedButton variant="gradient" size="lg" className="w-full text-xs">
                  <span>Track Application Status</span>
                  <ArrowRight className="h-4 w-4" />
                </AnimatedButton>
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
