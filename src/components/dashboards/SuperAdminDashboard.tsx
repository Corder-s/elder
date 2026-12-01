"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Shield, ArrowRight, Layers, Activity } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";

export function SuperAdminDashboard() {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/platform/metrics")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setMetrics(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-[#172B3A] dark:text-[#F0F6F9]">
            Platform Owner Overview
          </h2>
          <p className="text-xs text-[#516472] dark:text-[#9BB4C2] mt-0.5">
            Multi-tenant governance, NGO approvals &amp; billing telemetry
          </p>
        </div>
        <span className="text-[10px] font-bold text-[#123B4A] dark:text-[#89C9C3] uppercase tracking-wider bg-[#E6F4F3] dark:bg-[#17303C] px-2.5 py-1 rounded-full">
          Platform Owner
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#12232D] border border-[#DCE4EA] dark:border-[#1F3946] shadow-card">
          <span className="text-[11px] font-medium text-[#516472] dark:text-[#9BB4C2] block">Organizations</span>
          <span className="text-2xl font-black text-[#123B4A] dark:text-[#89C9C3] mt-0.5 block">
            {metrics?.organizations?.total ?? 0}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#12232D] border border-[#DCE4EA] dark:border-[#1F3946] shadow-card">
          <span className="text-[11px] font-medium text-[#516472] dark:text-[#9BB4C2] block">Pending Applications</span>
          <span className="text-2xl font-black text-[#168C83] mt-0.5 block">
            {metrics?.applications?.pending ?? 0}
          </span>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-[#516472] dark:text-[#9BB4C2]">
            Platform Administration Console
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs font-bold">
          <Link href="/platform/dashboard" className="p-3.5 rounded-xl bg-[#123B4A] text-white flex items-center justify-between">
            <span className="flex items-center gap-2"><Shield className="h-4 w-4" /> Open Full Platform Owner Console</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/platform/applications" className="p-3.5 rounded-xl bg-[#F5F7FA] dark:bg-[#17303C] flex items-center justify-between">
            <span className="flex items-center gap-2"><Building2 className="h-4 w-4 text-[#168C83]" /> Review NGO Applications</span>
            <ArrowRight className="h-4 w-4 text-[#516472]" />
          </Link>
          <Link href="/platform/usage" className="p-3.5 rounded-xl bg-[#F5F7FA] dark:bg-[#17303C] flex items-center justify-between">
            <span className="flex items-center gap-2"><Activity className="h-4 w-4 text-[#168C83]" /> Tenant Quotas &amp; AI Health</span>
            <ArrowRight className="h-4 w-4 text-[#516472]" />
          </Link>
          <Link href="/platform/plans" className="p-3.5 rounded-xl bg-[#F5F7FA] dark:bg-[#17303C] flex items-center justify-between">
            <span className="flex items-center gap-2"><Layers className="h-4 w-4 text-[#123B4A] dark:text-[#89C9C3]" /> Manage SaaS Plans</span>
            <ArrowRight className="h-4 w-4 text-[#516472]" />
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
