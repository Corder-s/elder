"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Building2, KeyRound, Lock, Phone, User } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import {
  BotanicalWavesBackdrop,
  NgoCareWorkspaceIllustration,
} from "@/components/illustrations/HealthcareIllustrations";
import {
  AnimatedButton,
  AnimatedCard,
  AnimatedInput,
  SuccessCheckmark,
} from "@/components/motion/MotionPrimitives";

function AcceptInvitationContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [token, setToken] = useState("");
  const [inviteInfo, setInviteInfo] = useState<any | null>(null);
  const [loadingInfo, setLoadingInfo] = useState(false);
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadTokenPreview = async (tok: string) => {
    if (!tok.trim()) return;
    setLoadingInfo(true);
    setError(null);
    try {
      const res = await fetch(`/api/invitations/accept?token=${encodeURIComponent(tok.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setInviteInfo(null);
        setError(data.error || "Invalid invitation token");
        return;
      }
      setInviteInfo(data.invitation);
      if (data.invitation?.inviteeName) {
        setFullName(data.invitation.inviteeName);
      }
    } catch {
      setError("Unable to verify invitation token.");
    } finally {
      setLoadingInfo(false);
    }
  };

  useEffect(() => {
    const urlToken = searchParams.get("token");
    if (urlToken) {
      setToken(urlToken);
      loadTokenPreview(urlToken);
    }
  }, [searchParams]);

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token.trim(), fullName, password, phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to accept invitation");
        return;
      }
      setSuccessMsg(data.message);
    } catch {
      setError("Network error while accepting invitation");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#F5FCFD] dark:bg-[#081A23] px-5 py-6 flex flex-col justify-between overflow-x-hidden select-none">
      <BotanicalWavesBackdrop />

      <div className="relative z-10 max-w-md w-full mx-auto flex items-center justify-between">
        <Link
          href="/login"
          className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] text-[#102B3B] dark:text-[#EBF9FA] shadow-card"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <Logo size="sm" showText={true} />
        <div className="w-10" aria-hidden="true" />
      </div>

      <div className="relative z-10 max-w-md w-full mx-auto my-auto space-y-5 py-5">
        <div className="text-center space-y-1.5">
          <NgoCareWorkspaceIllustration />
          <h1 className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
            Join Existing NGO
          </h1>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2]">
            Accept your workspace invitation token to activate your assigned role.
          </p>
        </div>

        {successMsg ? (
          <AnimatedCard className="p-6 text-center space-y-4">
            <SuccessCheckmark size={58} />
            <p className="text-xs font-semibold text-[#102B3B] dark:text-[#EBF9FA] leading-relaxed">
              {successMsg}
            </p>
            <AnimatedButton variant="gradient" size="lg" onClick={() => router.push("/login")} className="w-full">
              <span>Proceed to Log In</span>
              <ArrowRight className="h-4 w-4" />
            </AnimatedButton>
          </AnimatedCard>
        ) : (
          <AnimatedCard className="p-5 sm:p-6">
            <form onSubmit={handleAccept} className="space-y-3.5">
              {error && (
                <div className="p-3 rounded-2xl bg-[#EF5350]/12 border border-[#EF5350]/40 text-[#C62828] dark:text-[#FF8A80] text-xs font-semibold">
                  {error}
                </div>
              )}

              <div className="flex gap-2 items-end">
                <AnimatedInput
                  label="Invitation Token"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste invitation token"
                  icon={<KeyRound className="h-4 w-4" />}
                />
                <AnimatedButton
                  type="button"
                  variant="secondary"
                  size="md"
                  loading={loadingInfo}
                  onClick={() => loadTokenPreview(token)}
                  className="shrink-0 h-12 rounded-2xl px-4 text-xs"
                >
                  Check
                </AnimatedButton>
              </div>

              {inviteInfo && (
                <div className="p-3.5 rounded-2xl bg-[#DDF7F8] dark:bg-[#123341] border border-[#10BDB9]/40 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-extrabold text-[#006C78] dark:text-[#10BDB9]">
                    <Building2 className="h-4 w-4" />
                    <span>{inviteInfo.organizationName}</span>
                  </div>
                  <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">
                    Email: <strong className="text-[#102B3B] dark:text-white">{inviteInfo.email}</strong>
                  </p>
                  <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">
                    Role: <strong className="text-[#102B3B] dark:text-white">{inviteInfo.roleName}</strong>
                  </p>
                  {inviteInfo.branchName && (
                    <p className="text-[#4F6B7A] dark:text-[#8EB7C2]">
                      Branch: <strong className="text-[#102B3B] dark:text-white">{inviteInfo.branchName}</strong>
                    </p>
                  )}
                </div>
              )}

              {(!inviteInfo || inviteInfo.requiresPasswordSetup) && (
                <>
                  <AnimatedInput
                    required={!inviteInfo || inviteInfo.requiresPasswordSetup}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name"
                    icon={<User className="h-4 w-4" />}
                  />
                  <AnimatedInput
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone Number (optional)"
                    icon={<Phone className="h-4 w-4" />}
                  />
                  <AnimatedInput
                    togglePassword
                    required={!inviteInfo || inviteInfo.requiresPasswordSetup}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Set Strong Password (min 8 chars)"
                    icon={<Lock className="h-4 w-4" />}
                  />
                </>
              )}

              <AnimatedButton type="submit" variant="gradient" size="lg" loading={submitting} className="w-full text-xs">
                <span>{submitting ? "Activating Membership..." : "Accept Invitation & Join NGO"}</span>
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </AnimatedButton>
            </form>
          </AnimatedCard>
        )}
      </div>

      <div className="relative z-10 text-center text-[11px] font-semibold text-[#4F6B7A] dark:text-[#8EB7C2]">
        ElderCare OS • Server-Verified Workspace Invitations
      </div>
    </div>
  );
}

export default function AcceptInvitationPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5FCFD] dark:bg-[#081A23]" />}>
      <AcceptInvitationContent />
    </Suspense>
  );
}
