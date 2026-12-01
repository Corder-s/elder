"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowRight, Building2, Layers, Shield } from "lucide-react";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnimatedCard, AnimatedCounter } from "@/components/motion/MotionPrimitives";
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
          <h2 className="text-xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
            Platform Owner Overview
          </h2>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] mt-0.5">
            Multi-tenant governance, NGO approvals &amp; billing telemetry
          </p>
        </div>
        <span className="text-[10px] font-extrabold text-[#006C78] dark:text-[#10BDB9] uppercase tracking-wider bg-[#DDF7F8] dark:bg-[#123341] px-3 py-1 rounded-full">
          Platform Owner
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <AnimatedCard index={0} className="p-4">
          <span className="text-[11px] font-bold text-[#4F6B7A] dark:text-[#8EB7C2] block">Organizations</span>
          <span className="text-2xl font-black text-[#008C95] dark:text-[#10BDB9] mt-0.5 block">
            <AnimatedCounter value={Number(metrics?.organizations?.total ?? 0)} />
          </span>
        </AnimatedCard>
        <AnimatedCard index={1} className="p-4">
          <span className="text-[11px] font-bold text-[#4F6B7A] dark:text-[#8EB7C2] block">Pending Applications</span>
          <span className="text-2xl font-black text-[#FFB52E] mt-0.5 block">
            <AnimatedCounter value={Number(metrics?.applications?.pending ?? 0)} />
          </span>
        </AnimatedCard>
      </div>

      <AnimatedCard index={2}>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-extrabold uppercase tracking-wider text-[#4F6B7A] dark:text-[#8EB7C2]">
            Platform Administration Console
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs font-bold">
          <Link href="/platform/dashboard" className="p-3.5 rounded-2xl bg-teal-cta text-white flex items-center justify-between shadow-floating">
            <span className="flex items-center gap-2"><Shield className="h-4 w-4" /> Open Full Platform Owner Console</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/platform/applications" className="p-3.5 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] flex items-center justify-between">
            <span className="flex items-center gap-2"><Building2 className="h-4 w-4 text-[#008C95]" /> Review NGO Applications</span>
            <ArrowRight className="h-4 w-4 text-[#4F6B7A]" />
          </Link>
          <Link href="/platform/usage" className="p-3.5 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] flex items-center justify-between">
            <span className="flex items-center gap-2"><Activity className="h-4 w-4 text-[#008C95]" /> Tenant Quotas &amp; AI Health</span>
            <ArrowRight className="h-4 w-4 text-[#4F6B7A]" />
          </Link>
          <Link href="/platform/plans" className="p-3.5 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] flex items-center justify-between">
            <span className="flex items-center gap-2"><Layers className="h-4 w-4 text-[#008C95]" /> Manage SaaS Plans</span>
            <ArrowRight className="h-4 w-4 text-[#4F6B7A]" />
          </Link>
        </CardContent>
      </AnimatedCard>
    </div>
  );
}
