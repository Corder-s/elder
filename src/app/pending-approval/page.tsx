"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, KeyRound, LogOut, Send, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { BotanicalWavesBackdrop } from "@/components/illustrations/HealthcareIllustrations";
import { AnimatedButton, AnimatedCard, AnimatedInput } from "@/components/motion/MotionPrimitives";
import { useAuth } from "@/context/AuthContext";
import { PUBLIC_ACCOUNT_TYPES } from "@/lib/role-catalog";

export default function PendingApprovalPage() {
  const { user, logout } = useAuth();
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [orgSlug, setOrgSlug] = useState("");
  const [requestedRole, setRequestedRole] = useState("staff");
  const [reqError, setReqError] = useState<string | null>(null);
  const [reqSuccess, setReqSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadState = async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setPendingRequests(data.pendingRequests || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  const activePending = pendingRequests.find((r) => r.status === "pending_approval");

  const handleRequestAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    setReqError(null);
    setReqSuccess(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/request-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationSlug: orgSlug, requestedAccountType: requestedRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReqError(data.error || "Unable to submit access request");
        return;
      }
      setReqSuccess(`Access request submitted to ${data.organizationName}.`);
      await loadState();
    } catch {
      setReqError("Network error submitting access request");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#F5FCFD] dark:bg-[#081A23] flex flex-col justify-between px-5 py-8 overflow-x-hidden select-none">
      <BotanicalWavesBackdrop />

      <div className="relative z-10 max-w-md w-full mx-auto flex justify-center">
        <Logo size="sm" showText={true} />
      </div>

      <div className="relative z-10 max-w-md w-full mx-auto my-auto space-y-5 text-center py-4">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#DDF7F8] dark:bg-[#123341] border border-[#CBEAEC] dark:border-[#173B4B] text-[#008C95] dark:text-[#10BDB9] shadow-soft">
          <Clock className="h-8 w-8" />
        </div>

        {loading ? (
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2]">Checking organization membership...</p>
        ) : activePending ? (
          <>
            <div className="space-y-1.5">
              <span className="inline-block text-[10px] font-extrabold text-[#9B6300] uppercase tracking-wider bg-[#FFB52E]/20 px-3 py-1 rounded-full">
                Pending Approval
              </span>
              <h1 className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                Awaiting Administrator Approval
              </h1>
              <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] max-w-xs mx-auto leading-relaxed">
                Your organization membership request is currently awaiting approval.
              </p>
            </div>

            <AnimatedCard className="p-4 text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-[#4F6B7A] dark:text-[#8EB7C2]">Organization:</span>
                <span className="font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
                  {activePending.organization_name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#4F6B7A] dark:text-[#8EB7C2]">Requested Role:</span>
                <span className="font-extrabold text-[#008C95] dark:text-[#10BDB9] uppercase">
                  {activePending.requested_account_type}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#4F6B7A] dark:text-[#8EB7C2]">Status:</span>
                <span className="font-extrabold text-[#FFB52E]">Pending Review</span>
              </div>
            </AnimatedCard>
          </>
        ) : (
          <>
            <div className="space-y-1.5">
              <span className="inline-block text-[10px] font-extrabold text-[#006C78] dark:text-[#10BDB9] uppercase tracking-wider bg-[#DDF7F8] dark:bg-[#123341] px-3 py-1 rounded-full">
                Workspace Onboarding
              </span>
              <h1 className="text-xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                No Active NGO Workspace Linked
              </h1>
              <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] max-w-xs mx-auto leading-relaxed">
                Submit a request to join an existing NGO, register your NGO for review, or accept an invitation.
              </p>
              {user?.email && (
                <p className="text-[11px] font-semibold text-[#4F6B7A] dark:text-[#8EB7C2]">
                  Signed in as {user.email}
                </p>
              )}
            </div>

            <AnimatedCard className="p-4 text-left text-xs space-y-3">
              <p className="font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
                Request Access to Existing NGO
              </p>
              {reqError && (
                <div className="p-2.5 rounded-xl bg-[#EF5350]/12 text-[#C62828] dark:text-[#FF8A80] font-semibold">
                  {reqError}
                </div>
              )}
              {reqSuccess && (
                <div className="p-2.5 rounded-xl bg-[#4DBD75]/15 text-[#227D44] dark:text-[#7CE0A0] font-semibold">
                  {reqSuccess}
                </div>
              )}
              <form onSubmit={handleRequestAccess} className="space-y-2.5">
                <AnimatedInput
                  required
                  value={orgSlug}
                  onChange={(e) => setOrgSlug(e.target.value)}
                  placeholder="NGO Workspace Slug (e.g. sri-seva)"
                />
                <select
                  value={requestedRole}
                  onChange={(e) => setRequestedRole(e.target.value)}
                  className="w-full h-11 rounded-2xl border border-[#CBEAEC] dark:border-[#173B4B] bg-white dark:bg-[#0E2530] px-3.5 text-xs font-bold text-[#102B3B] dark:text-[#EBF9FA]"
                >
                  {PUBLIC_ACCOUNT_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <AnimatedButton type="submit" variant="gradient" size="md" loading={submitting} className="w-full rounded-2xl text-xs">
                  <Send className="h-3.5 w-3.5" />
                  <span>{submitting ? "Submitting..." : "Submit Access Request"}</span>
                </AnimatedButton>
              </form>
            </AnimatedCard>
          </>
        )}

        <div className="p-3.5 rounded-2xl bg-[#DDF7F8]/70 dark:bg-[#123341] border border-[#CBEAEC] dark:border-[#173B4B] text-left text-[11px] space-y-1">
          <div className="font-extrabold text-[#006C78] dark:text-[#10BDB9] flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4" />
            <span>Multi-Tenant Isolation Active</span>
          </div>
          <p className="text-[#4F6B7A] dark:text-[#8EB7C2] leading-relaxed">
            Workspace access stays protected until an NGO Administrator approves your request or provisions your NGO workspace.
          </p>
        </div>

        <div className="space-y-2">
          <Link href="/ngo-application" className="block">
            <AnimatedButton variant="gradient" size="md" className="w-full rounded-2xl text-xs">
              Register Your Existing NGO
            </AnimatedButton>
          </Link>
          <div className="grid grid-cols-2 gap-2">
            <Link href="/application-status" className="block">
              <AnimatedButton variant="outline" size="sm" className="w-full rounded-2xl text-[11px]">
                Application Status
              </AnimatedButton>
            </Link>
            <Link href="/accept-invitation" className="block">
              <AnimatedButton variant="outline" size="sm" className="w-full rounded-2xl text-[11px]">
                <KeyRound className="h-3.5 w-3.5" />
                <span>Accept Invite</span>
              </AnimatedButton>
            </Link>
          </div>
          <AnimatedButton
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => logout()}
            className="w-full text-[#EF5350]"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </AnimatedButton>
        </div>
      </div>

      <div className="relative z-10 text-center text-[10px] text-[#4F6B7A] dark:text-[#8EB7C2]">
        ElderCare OS • Secure Onboarding
      </div>
    </div>
  );
}
