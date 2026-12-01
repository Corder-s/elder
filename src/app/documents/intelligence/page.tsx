"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileText,
  RefreshCw,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const AI_SAFETY_NOTICE =
  "AI-extracted information may contain errors. Verify all information against the original document before saving it to an official resident record.";

export default function DocumentIntelligencePage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [docs, setDocs] = useState<any[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [editedValues, setEditedValues] = useState<Record<string, string>>({});
  const [formType, setFormType] = useState("resident_admission");
  const [queueFilter, setQueueFilter] = useState<"all" | "needs_review" | "extracted" | "failed" | "approved">("all");
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [jRes, dRes] = await Promise.all([
        fetch("/api/document-intelligence/jobs"),
        fetch("/api/documents?status=available"),
      ]);
      const jData = await jRes.json();
      const dData = await dRes.json();
      setJobs(jData.jobs || []);
      setDocs(dData.documents || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const loadJobDetail = async (jobId: string) => {
    setSelectedJobId(jobId);
    setMsg(null);
    const res = await fetch(`/api/document-intelligence/jobs/${jobId}/result`);
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Unable to load extraction result");
      setDetail(null);
      return;
    }
    setDetail(data);
    const fields = data.extraction?.extracted_fields || {};
    const init: Record<string, string> = {};
    for (const [k, v] of Object.entries<any>(fields)) {
      init[k] = v?.value !== null && v?.value !== undefined ? String(v.value) : "";
    }
    setEditedValues(init);
  };

  const enqueueDoc = async (documentId: string, forceReprocess = false) => {
    setMsg(null);
    const res = await fetch("/api/document-intelligence/process", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ documentId, forceReprocess, runImmediately: true }),
    });
    const data = await res.json();
    if (!res.ok) setMsg(data.error || "Failed to queue document");
    else {
      setMsg(forceReprocess ? "Failed job re-queued for processing." : "Document queued for OCR & extraction.");
      await loadAll();
    }
  };

  const saveReview = async () => {
    if (!selectedJobId) return;
    setMsg(null);
    const res = await fetch(`/api/document-intelligence/jobs/${selectedJobId}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        editedFields: editedValues,
        verifiedFieldKeys: Object.keys(editedValues),
      }),
    });
    const data = await res.json();
    if (!res.ok) setMsg(data.error || "Review save failed");
    else {
      setMsg("Human edits & field verifications saved.");
      await loadJobDetail(selectedJobId);
    }
  };

  const decide = async (decision: "approve" | "reject") => {
    if (!selectedJobId) return;
    setMsg(null);
    const res = await fetch(`/api/document-intelligence/jobs/${selectedJobId}/${decision}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewNotes: `${decision}d via Document Intelligence Console` }),
    });
    const data = await res.json();
    if (!res.ok) setMsg(data.error || `Failed to ${decision}`);
    else {
      setMsg(`Extraction ${decision}d.`);
      await loadAll();
      await loadJobDetail(selectedJobId);
    }
  };

  const generateForm = async () => {
    if (!selectedJobId) return;
    setMsg(null);
    const res = await fetch("/api/generated-forms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId: selectedJobId, formType }),
    });
    const data = await res.json();
    if (!res.ok) setMsg(data.error || "Form generation failed");
    else setMsg(`Draft form "${data.form.title}" created. Open Forms to review and submit.`);
  };

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link
              href="/documents"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-[#DCE4EA] text-[#172B3A] shadow-2xs"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-black text-[#172B3A]">AI Review Center</h1>
              <p className="text-[11px] text-[#556B7A]">OCR, confidence flags, human edits &amp; draft forms</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/forms"
              className="px-3 py-2 rounded-xl bg-[#E6F4F3] text-[#123B4A] text-xs font-bold"
            >
              Digital Forms
            </Link>
            <button
              onClick={loadAll}
              className="p-2 rounded-xl bg-white border border-[#DCE4EA] text-[#123B4A]"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{AI_SAFETY_NOTICE}</span>
        </div>

        {msg && (
          <div className="p-3 rounded-2xl bg-[#E6F4F3] text-xs font-semibold text-[#0E2E3A]">
            {msg}
          </div>
        )}

        <div className="p-4 rounded-3xl bg-white border border-[#DCE4EA] shadow-card space-y-2">
          <h2 className="text-xs font-black text-[#172B3A] uppercase">Queue Available Document</h2>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {docs.map((d) => (
              <button
                key={d.id}
                onClick={() => enqueueDoc(d.id)}
                className="px-3 py-2 rounded-xl bg-[#F5F7FA] border border-[#DCE4EA] text-xs font-bold text-[#172B3A] whitespace-nowrap hover:border-[#123B4A] flex items-center gap-1.5"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#123B4A]" />
                {d.title}
              </button>
            ))}
            {docs.length === 0 && (
              <span className="text-xs text-[#556B7A]">No available vault documents to queue.</span>
            )}
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-black text-[#172B3A] uppercase">Review Queue</h2>
            <div className="flex gap-1 overflow-x-auto">
              {(
                [
                  ["all", "All"],
                  ["needs_review", "Flagged"],
                  ["extracted", "Ready"],
                  ["approved", "Approved"],
                  ["failed", "Failed"],
                ] as const
              ).map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setQueueFilter(val)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap border ${
                    queueFilter === val
                      ? "bg-[#123B4A] text-white border-[#123B4A]"
                      : "bg-white text-[#556B7A] border-[#DCE4EA]"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
          {loading ? (
            <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] text-center text-xs text-[#556B7A]">
              Loading processing queue...
            </div>
          ) : jobs.filter((j) => queueFilter === "all" || j.status === queueFilter).length === 0 ? (
            <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] text-center text-xs text-[#556B7A]">
              No OCR processing jobs in this filter.
            </div>
          ) : (
            jobs
              .filter((j) => queueFilter === "all" || j.status === queueFilter)
              .map((j) => (
              <div
                key={j.id}
                onClick={() => loadJobDetail(j.id)}
                className={`p-4 rounded-3xl bg-white border shadow-card cursor-pointer flex items-center justify-between ${
                  selectedJobId === j.id ? "border-[#123B4A]" : "border-[#DCE4EA]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-[#E6F4F3] text-[#123B4A] flex items-center justify-center">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-black text-[#172B3A]">{j.document_title}</p>
                    <p className="text-[11px] text-[#556B7A]">
                      {j.predicted_category ? `${j.predicted_category} (${Math.round((j.classification_confidence || 0) * 100)}%)` : j.current_step}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {j.status === "failed" && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void enqueueDoc(j.document_id, true);
                      }}
                      className="px-2 py-1 rounded-lg bg-[#FFE4E6] text-[#E11D48] text-[10px] font-bold"
                    >
                      Retry
                    </button>
                  )}
                  <Badge variant="purple" className="text-[10px] uppercase">
                    {j.status.replace("_", " ")}
                  </Badge>
                </div>
              </div>
            ))
          )}
        </div>

        {detail?.extraction && (
          <div className="p-5 rounded-3xl bg-white border border-[#DCE4EA] shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-[#172B3A]">Side-by-Side Extraction Review</h3>
                <p className="text-[11px] text-[#556B7A]">
                  Category: {detail.extraction.predicted_category} • Confidence:{" "}
                  {Math.round(Number(detail.extraction.classification_confidence) * 100)}%
                </p>
              </div>
              <Badge variant="purple">{detail.job.status}</Badge>
            </div>

            {detail.extraction.prompt_injection_detected && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-bold">
                Prompt-injection pattern detected in source text. Treated strictly as untrusted data.
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3 rounded-2xl bg-[#F5F7FA] border border-[#DCE4EA] space-y-2">
                <p className="font-black text-[#172B3A]">Extracted Source Text</p>
                <pre className="whitespace-pre-wrap text-[11px] text-[#556B7A] max-h-72 overflow-y-auto">
                  {detail.extraction.raw_text || "(No text extracted)"}
                </pre>
              </div>

              <div className="space-y-2.5">
                <p className="font-black text-[#172B3A]">Structured Fields (Editable)</p>
                {Object.entries<any>(detail.extraction.extracted_fields || {}).map(([k, meta]) => (
                  <div key={k} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="font-bold text-[#172B3A]">{k}</span>
                      <span className="text-[#556B7A]">
                        {meta?.pageNumber ? `p.${meta.pageNumber}` : "absent"} •{" "}
                        {Math.round((meta?.confidence || 0) * 100)}% •{" "}
                        {meta?.verified ? "Verified" : "Unverified"}
                      </span>
                    </div>
                    {meta?.sourceText && (
                      <p className="text-[10px] text-[#556B7A] truncate">Source: &ldquo;{meta.sourceText}&rdquo;</p>
                    )}
                    <input
                      value={editedValues[k] ?? ""}
                      onChange={(e) => setEditedValues((prev) => ({ ...prev, [k]: e.target.value }))}
                      placeholder="null (not found in source)"
                      className="w-full px-3 py-1.5 rounded-xl border border-[#DCE4EA] text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#DCE4EA]">
              <Button onClick={saveReview} variant="outline" className="rounded-xl text-xs font-bold">
                Save Human Edits
              </Button>
              <Button onClick={() => decide("approve")} className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
                <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Approve Extraction
              </Button>
              <Button onClick={() => decide("reject")} className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">
                <XCircle className="h-3.5 w-3.5 mr-1" /> Reject
              </Button>
            </div>

            {detail.job.status === "approved" && (
              <div className="p-3 rounded-2xl bg-[#F5F7FA] border border-[#DCE4EA] flex flex-wrap items-center gap-2 text-xs">
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#DCE4EA] bg-white font-bold"
                >
                  <option value="resident_admission">New Resident Admission Form</option>
                  <option value="resident_profile">Resident Profile Form</option>
                  <option value="guardian_family">Guardian & Family Form</option>
                  <option value="emergency_contact">Emergency Contact Form</option>
                  <option value="rescue_registration">Rescue Case Registration Form</option>
                  <option value="expense_draft">Expense Voucher Draft</option>
                  <option value="employee_draft">Employee Onboarding Draft</option>
                  <option value="document_verification">Document Verification Checklist</option>
                  <option value="medical_summary_review">Medical Document Summary (Clinician)</option>
                </select>
                <Button onClick={generateForm} className="rounded-xl bg-[#123B4A] text-white text-xs font-bold">
                  Generate Digital Form Draft
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
