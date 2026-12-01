"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Search,
  RefreshCw,
  CheckCircle2,
  Ban,
  ShieldCheck,
  X,
  ClipboardCheck,
} from "lucide-react";

export default function PlatformOrganizationsPage() {
  const [orgs, setOrgs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [inspectOrg, setInspectOrg] = useState<any | null>(null);
  const [inspectData, setInspectData] = useState<any | null>(null);

  const fetchOrgs = React.useCallback(async () => {
    try {
      const res = await fetch("/api/platform/organizations");
      if (res.ok) {
        const data = await res.json();
        setOrgs(data.organizations || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrgs();
  }, [fetchOrgs]);

  const toggleStatus = async (orgId: string, currentStatus: string) => {
    const newStatus = currentStatus === "active" || currentStatus === "trial" ? "suspended" : "active";
    setActionLoading(orgId);
    try {
      const res = await fetch("/api/platform/organizations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId: orgId, status: newStatus }),
      });
      if (res.ok) {
        await fetchOrgs();
      }
    } finally {
      setActionLoading(null);
    }
  };

  const openGovernance = async (org: any) => {
    setInspectOrg(org);
    setInspectData(null);
    const res = await fetch(`/api/platform/organizations/${org.id}/users`);
    if (res.ok) {
      setInspectData(await res.json());
    }
  };

  const filteredOrgs = orgs.filter(
    (o) =>
      o.name.toLowerCase().includes(search.toLowerCase()) ||
      o.slug.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#0D0B1E] text-white flex flex-col">
      <header className="border-b border-teal-900/40 bg-[#14102E]/80 backdrop-blur-md px-6 py-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <Link href="/platform/overview" className="p-1.5 rounded-lg hover:bg-teal-900/40 text-teal-300">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-base font-extrabold tracking-tight">Customer Workspaces Governance</h1>
            <span className="text-[10px] text-teal-300/70 font-semibold uppercase tracking-wider">
              {orgs.length} Provisioned Tenant Workspaces
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/platform/applications"
            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <ClipboardCheck className="w-3.5 h-3.5" /> NGO Applications
          </Link>
          <button
            onClick={fetchOrgs}
            className="p-2 rounded-xl bg-teal-950/60 border border-teal-800/40 hover:bg-teal-900/60 text-teal-300 text-xs font-semibold flex items-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 space-y-6">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-teal-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer workspace name or slug..."
            className="w-full bg-[#181339] border border-teal-900/60 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#168C83]"
          />
        </div>

        <div className="bg-[#181339] border border-teal-900/40 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-teal-900/40 bg-[#14102E] text-teal-300/80 uppercase tracking-wider font-bold">
                  <th className="py-3.5 px-4">Customer Workspace</th>
                  <th className="py-3.5 px-4">Setup Status</th>
                  <th className="py-3.5 px-4">Aggregate Counts &amp; Storage</th>
                  <th className="py-3.5 px-4">Subscription</th>
                  <th className="py-3.5 px-4">Workspace Status</th>
                  <th className="py-3.5 px-4 text-right">Governance Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-900/30">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-teal-400">
                      Loading customer workspaces...
                    </td>
                  </tr>
                ) : filteredOrgs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-teal-400">
                      No workspaces found.
                    </td>
                  </tr>
                ) : (
                  filteredOrgs.map((org) => (
                    <tr key={org.id} className="hover:bg-teal-950/20 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2 font-bold text-white">
                          <Building2 className="w-4 h-4 text-[#168C83]" />
                          <span>{org.name}</span>
                        </div>
                        <code className="text-[10px] text-teal-300/80 font-mono">
                          {org.slug} • {org.city || "India"}
                        </code>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`text-[10px] font-bold uppercase ${org.setup_completed ? "text-emerald-300" : "text-amber-300"}`}>
                          {org.setup_completed ? "Setup Complete" : "Setup In Progress"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-teal-200">
                        <p>{org.user_count ?? 0} active members • {org.resident_count ?? 0} residents</p>
                        <p className="text-[10px] text-teal-300/70">
                          {org.branch_count ?? 0} branches • {Math.round(Number(org.storage_bytes || 0) / 1024)} KB
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-white">{org.plan_name || "Starter"}</span>
                        <span className="block text-[10px] text-teal-300/60">
                          {org.subscription_status || org.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            org.status === "active"
                              ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                              : org.status === "trial"
                              ? "bg-amber-950 text-amber-300 border border-amber-800"
                              : "bg-rose-950 text-rose-300 border border-rose-800"
                          }`}
                        >
                          {org.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => openGovernance(org)}
                          className="px-2.5 py-1.5 rounded-lg bg-teal-950 text-teal-200 border border-teal-800/50 text-[11px] font-bold hover:bg-teal-900/60 inline-flex items-center gap-1"
                        >
                          <ShieldCheck className="w-3 h-3" /> Telemetry
                        </button>
                        <button
                          disabled={actionLoading === org.id}
                          onClick={() => toggleStatus(org.id, org.status)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 ${
                            org.status === "suspended"
                              ? "bg-emerald-900/60 text-emerald-200 border border-emerald-700"
                              : "bg-rose-950/80 text-rose-200 border border-rose-800"
                          }`}
                        >
                          {org.status === "suspended" ? <CheckCircle2 className="w-3 h-3" /> : <Ban className="w-3 h-3" />}
                          {org.status === "suspended" ? "Activate" : "Suspend"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {inspectOrg && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#181339] border border-teal-800/60 rounded-2xl max-w-lg w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold">{inspectOrg.name} — Governance Telemetry</h2>
              <button onClick={() => setInspectOrg(null)} className="text-teal-300">
                <X className="w-4 h-4" />
              </button>
            </div>
            {!inspectData ? (
              <p className="text-teal-300">Loading telemetry...</p>
            ) : (
              <>
                <div className="p-3 rounded-xl bg-[#14102E] border border-teal-900/50 space-y-1">
                  <p>Active Members: <strong>{inspectData.summary?.active_members ?? 0}</strong></p>
                  <p>Branches: <strong>{inspectData.summary?.branches_count ?? 0}</strong></p>
                  <p>Storage: <strong>{Math.round(Number(inspectData.summary?.storage_bytes || 0) / 1024)} KB</strong></p>
                </div>
                <div>
                  <h3 className="font-bold text-teal-300 mb-2">Platform Audit Events</h3>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {(inspectData.platformAuditLogs || []).map((a: any) => (
                      <div key={a.id} className="p-2 rounded-lg bg-[#14102E] text-[11px] flex justify-between">
                        <span>{a.action} ({a.resource_type})</span>
                        <span className="text-teal-400">{new Date(a.created_at).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
