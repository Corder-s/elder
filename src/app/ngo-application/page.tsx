"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  FileCheck2,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  LogOut,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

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
      <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center p-6 text-xs text-[#556B7A]">
        Checking authentication...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA] px-4 py-6 max-w-xl mx-auto space-y-5 select-none">
      <div className="flex items-center justify-between">
        <Link
          href="/application-status"
          className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white border border-[#DCE4EA] text-[#172B3A]"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-[#123B4A] uppercase tracking-wider bg-[#E6F4F3] px-3 py-1 rounded-full">
            NGO Onboarding • Step {step}/3
          </span>
          <button
            onClick={() => logout()}
            className="p-2 rounded-xl bg-white border border-[#DCE4EA] text-[#E11D48]"
            title="Sign Out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="text-center flex flex-col items-center">
        <Logo size="md" showText={false} className="mb-2" />
        <h1 className="text-xl font-black text-[#172B3A]">Register Your Existing NGO</h1>
        <p className="text-xs text-[#556B7A] mt-1">
          Submit your organization registration details and verification documents for Platform Governance review.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-2xl bg-[#FFE4E6] border border-[#FDA4AF] text-[#E11D48] text-xs font-semibold flex items-start gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {step === 1 && (
        <form onSubmit={handleCreateApplication} className="p-5 rounded-3xl bg-white border border-[#DCE4EA] shadow-card space-y-3 text-xs">
          <div className="flex items-center gap-2 font-black text-[#172B3A] text-sm">
            <Building2 className="h-4 w-4 text-[#123B4A]" />
            <span>Organization &amp; Representative Details</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              required
              placeholder="NGO / Old Age Home Legal Name *"
              value={form.ngoName}
              onChange={(e) => handleNameChange(e.target.value)}
              className="h-11 rounded-2xl border border-[#DCE4EA] bg-[#F5F7FA] px-3 sm:col-span-2"
            />
            <input
              required
              placeholder="Workspace Slug (e.g. sri-seva) *"
              value={form.ngoSlug}
              onChange={(e) => setForm({ ...form, ngoSlug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })}
              className="h-11 rounded-2xl border border-[#DCE4EA] bg-[#F5F7FA] px-3"
            />
            <input
              required
              placeholder="Trust / Society Reg. Number *"
              value={form.registrationNumber}
              onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
              className="h-11 rounded-2xl border border-[#DCE4EA] bg-[#F5F7FA] px-3"
            />
            <input
              placeholder="80G Certificate Number (Optional)"
              value={form.taxExempt80gNumber}
              onChange={(e) => setForm({ ...form, taxExempt80gNumber: e.target.value })}
              className="h-11 rounded-2xl border border-[#DCE4EA] bg-[#F5F7FA] px-3"
            />
            <input
              placeholder="NGO Darpan ID (Optional)"
              value={form.darpanId}
              onChange={(e) => setForm({ ...form, darpanId: e.target.value })}
              className="h-11 rounded-2xl border border-[#DCE4EA] bg-[#F5F7FA] px-3"
            />
            <input
              required
              type="email"
              placeholder="Official Organization Email *"
              value={form.officialEmail}
              onChange={(e) => setForm({ ...form, officialEmail: e.target.value })}
              className="h-11 rounded-2xl border border-[#DCE4EA] bg-[#F5F7FA] px-3"
            />
            <input
              required
              placeholder="Official Phone Number *"
              value={form.officialPhone}
              onChange={(e) => setForm({ ...form, officialPhone: e.target.value })}
              className="h-11 rounded-2xl border border-[#DCE4EA] bg-[#F5F7FA] px-3"
            />
            <input
              required
              placeholder="Registered Street Address *"
              value={form.addressLine1}
              onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
              className="h-11 rounded-2xl border border-[#DCE4EA] bg-[#F5F7FA] px-3 sm:col-span-2"
            />
            <input
              required
              placeholder="City *"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="h-11 rounded-2xl border border-[#DCE4EA] bg-[#F5F7FA] px-3"
            />
            <input
              required
              placeholder="State *"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="h-11 rounded-2xl border border-[#DCE4EA] bg-[#F5F7FA] px-3"
            />
            <input
              required
              placeholder="Authorized Representative Name *"
              value={form.representativeName}
              onChange={(e) => setForm({ ...form, representativeName: e.target.value })}
              className="h-11 rounded-2xl border border-[#DCE4EA] bg-[#F5F7FA] px-3"
            />
            <input
              placeholder="Representative Designation"
              value={form.representativeDesignation}
              onChange={(e) => setForm({ ...form, representativeDesignation: e.target.value })}
              className="h-11 rounded-2xl border border-[#DCE4EA] bg-[#F5F7FA] px-3"
            />
          </div>

          <Button type="submit" disabled={submitting} className="w-full h-11 rounded-2xl bg-[#123B4A] text-white font-bold text-xs">
            {submitting ? "Saving Application..." : "Continue to Document Verification →"}
          </Button>
        </form>
      )}

      {step === 2 && applicationId && (
        <div className="p-5 rounded-3xl bg-white border border-[#DCE4EA] shadow-card space-y-4 text-xs">
          <div className="flex items-center gap-2 font-black text-[#172B3A] text-sm">
            <UploadCloud className="h-4 w-4 text-[#123B4A]" />
            <span>Upload Verification Documents (PDF / JPG / PNG)</span>
          </div>

          <select
            value={selectedDocType}
            onChange={(e) => setSelectedDocType(e.target.value)}
            className="w-full h-11 rounded-2xl border border-[#DCE4EA] bg-[#F5F7FA] px-3 font-semibold"
          >
            {DOC_TYPES.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>

          <label className="block p-5 rounded-2xl border-2 border-dashed border-[#DDD6FE] bg-[#F5F7FA] text-center cursor-pointer hover:border-[#123B4A]">
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={handleFileUpload}
              disabled={uploading}
              className="hidden"
            />
            <UploadCloud className="h-6 w-6 text-[#123B4A] mx-auto mb-1" />
            <span className="font-bold text-[#172B3A] block">
              {uploading ? "Verifying & Uploading..." : "Tap to select verification file"}
            </span>
            <span className="text-[11px] text-[#556B7A]">Max 10 MB • Verified via SHA-256 &amp; magic signature</span>
          </label>

          {uploadedDocs.length > 0 && (
            <div className="space-y-2">
              <p className="font-bold text-[#172B3A]">Uploaded Documents ({uploadedDocs.length})</p>
              {uploadedDocs.map((doc) => (
                <div key={doc.id} className="p-3 rounded-2xl bg-[#F5F7FA] border border-[#DCE4EA] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileCheck2 className="h-4 w-4 text-[#16A34A]" />
                    <div>
                      <p className="font-bold text-[#172B3A]">{doc.file_name}</p>
                      <p className="text-[10px] text-[#556B7A] uppercase">{doc.document_type.replace(/_/g, " ")}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-[#D97706] uppercase">{doc.verification_status}</span>
                </div>
              ))}
            </div>
          )}

          <Button
            onClick={() => setStep(3)}
            disabled={uploadedDocs.length === 0}
            className="w-full h-11 rounded-2xl bg-[#123B4A] text-white font-bold text-xs"
          >
            Submit Application for Review →
          </Button>
        </div>
      )}

      {step === 3 && (
        <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] shadow-card text-center space-y-4">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-black text-[#172B3A]">NGO Application Submitted</h2>
          <p className="text-xs text-[#556B7A] leading-relaxed">
            Your existing NGO details and verification documents are now in the Platform Governance review queue. Once approved, you can select your trial/subscription plan to auto-provision your isolated workspace.
          </p>
          <Link href="/application-status" className="block">
            <Button className="w-full rounded-2xl bg-[#123B4A] text-white font-bold text-xs">
              Track Application Status →
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
