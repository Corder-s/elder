"use client";

import React, { useEffect, useState } from "react";
import { PlatformShell } from "@/components/platform/PlatformShell";

export default function PlatformUsagePage() {
  const [tenantUsage, setTenantUsage] = useState<any[]>([]);
  const [aiStats, setAiStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/platform/billing").then((r) => (r.ok ? r.json() : ({} as any))),
      fetch("/api/platform/ai-usage").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([bill, ai]: [any, any]) => {
        setTenantUsage(bill.tenantUsage || []);
        setAiStats(ai);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <PlatformShell title="Tenant Quota, AI & Service Usage" subtitle="Aggregate metadata only — zero private NGO content">
      {loading ? (
        <div className="p-6 rounded-2xl bg-[#181339] border border-teal-900/40 text-xs text-teal-300">
          Loading usage metrics...
        </div>
      ) : (
        <div className="space-y-6">
          {aiStats?.summary30d && (
            <div className="p-4 rounded-2xl bg-[#181339] border border-teal-900/40 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-white">AI &amp; OCR Service Health (30d Metadata Only)</h2>
                <span className="text-[10px] text-emerald-400 font-bold uppercase">
                  {aiStats.privacyMode}
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-teal-200">
                <div className="p-3 rounded-xl bg-black/20">
                  <p className="text-[10px] text-teal-400">Total AI Calls</p>
                  <p className="text-lg font-black text-white">{aiStats.summary30d.total_calls}</p>
                </div>
                <div className="p-3 rounded-xl bg-black/20">
                  <p className="text-[10px] text-teal-400">Timeouts / Fallbacks</p>
                  <p className="text-lg font-black text-amber-400">
                    {aiStats.summary30d.timeout_calls} / {aiStats.summary30d.fallback_calls}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-black/20">
                  <p className="text-[10px] text-teal-400">Avg Latency</p>
                  <p className="text-lg font-black text-white">{aiStats.summary30d.avg_latency_ms} ms</p>
                </div>
                <div className="p-3 rounded-xl bg-black/20">
                  <p className="text-[10px] text-teal-400">Est. Cost (USD)</p>
                  <p className="text-lg font-black text-emerald-400">
                    ${Number(aiStats.summary30d.total_estimated_cost_usd || 0).toFixed(4)}
                  </p>
                </div>
              </div>
              {aiStats.documentQueueHealth && (
                <p className="text-[11px] text-teal-300">
                  OCR / Extraction Telemetry (30d): {aiStats.documentQueueHealth.completed_jobs} completed •{" "}
                  {aiStats.documentQueueHealth.flagged_jobs} flagged •{" "}
                  {aiStats.documentQueueHealth.failed_jobs} failed
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tenantUsage.map((u) => (
              <div key={u.organization_id} className="p-4 rounded-2xl bg-[#181339] border border-teal-900/40 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">{u.organization_name}</h3>
                  <span className="text-[11px] text-teal-300 uppercase font-bold">
                    {u.plan_name || "N/A"} • {u.subscription_status || "trial"}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-teal-200/80">
                  <p>Residents: {u.active_residents} / {u.resident_limit ?? "-"}</p>
                  <p>Staff: {u.active_staff} / {u.staff_limit ?? "-"}</p>
                  <p>Branches: {u.active_branches} / {u.branch_limit ?? "-"}</p>
                  <p>Storage: {Math.round(Number(u.storage_bytes || 0) / (1024 * 1024))} / {u.storage_limit_mb ?? "-"} MB</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </PlatformShell>
  );
}
