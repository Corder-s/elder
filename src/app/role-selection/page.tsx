"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, CheckCircle2, LogOut } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { BotanicalWavesBackdrop } from "@/components/illustrations/HealthcareIllustrations";
import { AnimatedButton, AnimatedCard } from "@/components/motion/MotionPrimitives";
import { useAuth } from "@/context/AuthContext";

export default function WorkspaceSelectorPage() {
  const router = useRouter();
  const { isLoading, isAuthenticated, isPlatformAdmin, memberships, activeOrgId, switchWorkspace, logout } = useAuth();
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }
    if (isPlatformAdmin) {
      router.replace("/platform/overview");
      return;
    }
    if (memberships.length === 0) {
      router.replace("/pending-approval");
    }
  }, [isLoading, isAuthenticated, isPlatformAdmin, memberships.length, router]);

  const handleSelectWorkspace = async (orgId: string) => {
    setError(null);
    setSwitchingId(orgId);
    const ok = await switchWorkspace(orgId);
    setSwitchingId(null);
    if (!ok) {
      setError("Unable to enter selected workspace. Your membership may have been suspended.");
      return;
    }
    router.replace("/");
  };

  return (
    <div className="relative min-h-screen bg-[#F5FCFD] dark:bg-[#081A23] px-5 py-8 flex flex-col justify-between overflow-x-hidden select-none">
      <BotanicalWavesBackdrop />

      <div className="relative z-10 max-w-md w-full mx-auto flex justify-center">
        <Logo size="sm" showText={true} />
      </div>

      <div className="relative z-10 max-w-md w-full mx-auto my-auto space-y-5 py-4">
        <div className="text-center space-y-1.5">
          <span className="inline-block text-[10px] font-extrabold text-[#006C78] dark:text-[#10BDB9] uppercase tracking-wider bg-[#DDF7F8] dark:bg-[#123341] px-3 py-1 rounded-full">
            Authorized Workspaces
          </span>
          <h1 className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
            Select Organization
          </h1>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2]">
            Choose an organization workspace from your server-verified memberships.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-2xl bg-[#EF5350]/12 border border-[#EF5350]/40 text-[#C62828] dark:text-[#FF8A80] text-xs font-semibold">
            {error}
          </div>
        )}

        <div className="space-y-2.5">
          {memberships.map((m, idx) => {
            const isActive = activeOrgId === m.organizationId;
            return (
              <AnimatedCard
                key={m.organizationId}
                index={idx}
                hoverLift
                onClick={() => handleSelectWorkspace(m.organizationId)}
                className={`p-4 cursor-pointer flex items-center justify-between transition-all ${isActive
                  ? "bg-[#DDF7F8]/70 dark:bg-[#123341] border-[#008C95] dark:border-[#10BDB9]"
                  : "hover:border-[#10BDB9]"
                  }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-11 w-11 rounded-2xl bg-[#DDF7F8] dark:bg-[#123341] text-[#008C95] dark:text-[#10BDB9] flex items-center justify-center shrink-0">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-[#102B3B] dark:text-[#EBF9FA] truncate">
                      {m.organizationName}
                    </p>
                    <p className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">
                      Role: <strong className="text-[#008C95] dark:text-[#10BDB9]">{m.roleName}</strong>
                    </p>
                  </div>
                </div>
                {switchingId === m.organizationId ? (
                  <span className="text-xs font-extrabold text-[#008C95]">Opening...</span>
                ) : isActive ? (
                  <CheckCircle2 className="h-5 w-5 text-[#4DBD75] shrink-0" />
                ) : (
                  <ArrowRight className="h-4 w-4 text-[#4F6B7A] shrink-0" />
                )}
              </AnimatedCard>
            );
          })}
        </div>

        <AnimatedButton variant="ghost" size="sm" onClick={() => logout()} className="w-full text-[#EF5350]">
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </AnimatedButton>
      </div>

      <div className="relative z-10 text-center text-[10px] text-[#4F6B7A] dark:text-[#8EB7C2]">
        ElderCare OS • Multi-Tenant Access Selector
      </div>
    </div>
  );
}
