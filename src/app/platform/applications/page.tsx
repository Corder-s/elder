"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileCheck2,
  RefreshCw,
  Clock,
} from "lucide-react";

export default function PlatformApplicationsPage() {
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [notesByApp, setNotesByApp] = useState<Record<string, string>>({});
  const [infoByApp, setInfoByApp] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchApps = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/platform/applications", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setApplications(data.applications || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApps();
  }, [fetchApps]);

  const handleAction = async (
    applicationId: string,
    action: "mark_under_review" | "approve" | "reject" | "request_info"
  ) => {
    setMsg(null);
    setBusyId(applicationId);
    try {
      const res = await fetch("/api/platform/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationId,
          action,
          reviewNotes: notesByApp[applicationId] || undefined,
          requestedInfoMessage: infoByApp[applicationId] || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) setMsg(data.error || "Action failed");
      else {
        setMsg(`Application updated (${action.replace(/_/g, " ")}).`);
        await fetchApps();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDocAction = async (documentId: string, action: "verify_document" | "reject_document") => {
    setMsg(null);
    const res = await fetch("/api/platform/applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ documentId, action }),
    });
    if (res.ok) {
      setMsg(`Document ${action === "verify_document" ? "verified" : "rejected"}.`);
      await fetchApps();
    }
  };

  return (
    <div className="min-h-screen bg-[#0D0B1E] text-white flex flex-col">
      <header className="border-b border-teal-900/40 bg-[#14102E]/80 backdrop-blur-md px-6 py-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <Link href="/platform/overview" className="p-1.5 rounded-lg hover:bg-teal-900/40 text-teal-300">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-base font-extrabold tracking-tight">NGO Verification &amp; Onboarding Queue</h1>
            <span className="text-[10px] text-teal-300/70 font-semibold uppercase tracking-wider">
              {applications.length} Submitted Applications
            </span>
          </div>
        </div>
        <button
          onClick={fetchApps}
          className="p-2 rounded-xl bg-teal-950/60 border border-teal-800/40 hover:bg-teal-900/60 text-teal-300 text-xs font-semibold flex items-center gap-2"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 space-y-5">
        {msg && (
          <div className="p-3 rounded-xl bg-teal-950 border border-teal-700 text-teal-100 text-xs font-semibold">
            {msg}
          </div>
        )}

        {loading ? (
          <div className="p-8 rounded-2xl bg-[#181339] border border-teal-900/40 text-center text-xs text-teal-300">
            Loading NGO applications...
          </div>
        ) : applications.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#181339] border border-teal-900/40 text-center text-xs text-teal-300">
            No NGO applications submitted yet.
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => (
              <div key={app.id} className="p-5 rounded-2xl bg-[#181339] border border-teal-900/40 space-y-4 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-white">{app.ngo_name}</h2>
                    <p className="text-teal-300/80">
                      Slug: <code>{app.ngo_slug}</code> • Reg#: {app.registration_number} • {app.city}, {app.state}
                    </p>
                    <p className="text-teal-300/60 text-[11px]">
                      Representative: {app.representative_name} ({app.applicant_email}) •{" "}
                      {app.applicant_email_verified_at ? "Email Verified" : "Email Unverified"}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-950 border border-teal-700 text-teal-200">
                    {app.status.replace(/_/g, " ")}
                  </span>
                </div>

                {/* Submitted Verification Documents */}
                <div className="space-y-2 border-t border-teal-900/50 pt-3">
                  <p className="font-bold text-teal-300">Verification Documents ({(app.documents || []).length})</p>
                  {(app.documents || []).length === 0 ? (
                    <p className="text-teal-300/60">No documents attached yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {app.documents.map((d: any) => (
                        <div key={d.id} className="p-3 rounded-xl bg-[#14102E] border border-teal-900/50 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-bold text-white flex items-center gap-1.5">
                              <FileCheck2 className="w-3.5 h-3.5 text-teal-400" />
                              {d.file_name}
                            </p>
                            <p className="text-[10px] text-teal-300/70 uppercase">
                              {d.document_type.replace(/_/g, " ")} • Status: {d.verification_status}
                            </p>
                          </div>
                          {d.verification_status === "pending" && (
                            <div className="flex gap-1">
                              <button
                                onClick={() => handleDocAction(d.id, "verify_document")}
                                className="px-2 py-1 rounded-lg bg-emerald-900/60 text-emerald-200 font-bold text-[10px]"
                              >
                                Verify
                              </button>
                              <button
                                onClick={() => handleDocAction(d.id, "reject_document")}
                                className="px-2 py-1 rounded-lg bg-rose-950 text-rose-200 font-bold text-[10px]"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {app.status !== "provisioned" && (
                  <div className="border-t border-teal-900/50 pt-3 space-y-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <input
                        placeholder="Reviewer notes / rejection reason"
                        value={notesByApp[app.id] || ""}
                        onChange={(e) => setNotesByApp((p) => ({ ...p, [app.id]: e.target.value }))}
                        className="bg-[#14102E] border border-teal-900 rounded-xl px-3 py-2 text-white"
                      />
                      <input
                        placeholder="Message if requesting additional info"
                        value={infoByApp[app.id] || ""}
                        onChange={(e) => setInfoByApp((p) => ({ ...p, [app.id]: e.target.value }))}
                        className="bg-[#14102E] border border-teal-900 rounded-xl px-3 py-2 text-white"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        disabled={busyId === app.id}
                        onClick={() => handleAction(app.id, "mark_under_review")}
                        className="px-3 py-1.5 rounded-xl bg-teal-950 border border-teal-700 text-teal-200 font-bold flex items-center gap-1"
                      >
                        <Clock className="w-3.5 h-3.5" /> Under Review
                      </button>
                      <button
                        disabled={busyId === app.id}
                        onClick={() => handleAction(app.id, "approve")}
                        className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve NGO
                      </button>
                      <button
                        disabled={busyId === app.id}
                        onClick={() => handleAction(app.id, "request_info")}
                        className="px-3 py-1.5 rounded-xl bg-amber-700 hover:bg-amber-600 text-white font-bold flex items-center gap-1"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" /> Request Info
                      </button>
                      <button
                        disabled={busyId === app.id}
                        onClick={() => handleAction(app.id, "reject")}
                        className="px-3 py-1.5 rounded-xl bg-rose-800 hover:bg-rose-700 text-white font-bold flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
