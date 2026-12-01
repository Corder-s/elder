"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/context/AuthContext";
import { AdministratorDashboard } from "@/components/dashboards/AdministratorDashboard";
import { DoctorDashboard } from "@/components/dashboards/DoctorDashboard";
import { CaretakerDashboard } from "@/components/dashboards/CaretakerDashboard";
import { AccountantDashboard } from "@/components/dashboards/AccountantDashboard";
import { StaffDashboard } from "@/components/dashboards/StaffDashboard";
import { VolunteerDashboard } from "@/components/dashboards/VolunteerDashboard";
import { FamilyDashboard } from "@/components/dashboards/FamilyDashboard";
import { SplashScreen } from "@/components/brand/SplashScreen";
import { Building2, Shield } from "lucide-react";

export default function HomePage() {
  const router = useRouter();
  const {
    user,
    isAuthenticated,
    isPlatformAdmin,
    isLoading,
    currentRole,
    activeOrgId,
    activeOrgName,
    memberships,
    switchWorkspace,
  } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace("/welcome");
      return;
    }
    if (isPlatformAdmin) {
      router.replace("/platform/overview");
      return;
    }
    if (!activeOrgId) {
      router.replace("/pending-approval");
    }
  }, [isLoading, isAuthenticated, isPlatformAdmin, activeOrgId, router]);

  if (isLoading || !isAuthenticated || isPlatformAdmin || !activeOrgId) {
    return <SplashScreen />;
  }

  const renderDashboard = () => {
    switch (currentRole) {
      case "doctor":
        return <DoctorDashboard />;
      case "nurse":
        return <CaretakerDashboard />;
      case "accountant":
        return <AccountantDashboard />;
      case "staff":
        return <StaffDashboard />;
      case "volunteer":
        return <VolunteerDashboard />;
      case "family_guardian":
        return <FamilyDashboard />;
      case "ngo_admin":
      default:
        return <AdministratorDashboard />;
    }
  };

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] shadow-card text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Building2 className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9] shrink-0" />
            <span className="font-extrabold text-[#102B3B] dark:text-[#EBF9FA] truncate">
              {activeOrgName || user?.organizationId}
            </span>
          </div>
          {memberships.length > 1 ? (
            <select
              aria-label="Switch active workspace"
              value={activeOrgId}
              onChange={(e) => switchWorkspace(e.target.value)}
              className="px-2.5 py-1 rounded-xl border border-[#CBEAEC] dark:border-[#173B4B] bg-[#F5FCFD] dark:bg-[#123341] font-bold text-[#008C95] dark:text-[#10BDB9] text-[11px]"
            >
              {memberships.map((m) => (
                <option key={m.organizationId} value={m.organizationId}>
                  {m.organizationName} ({m.roleName})
                </option>
              ))}
            </select>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#DDF7F8] dark:bg-[#123341] text-[#006C78] dark:text-[#10BDB9] font-bold text-[10px]">
              <Shield className="h-3 w-3" />
              <span>{memberships[0]?.roleName || currentRole}</span>
            </span>
          )}
        </div>

        {renderDashboard()}
      </div>
    </AppShell>
  );
}
