"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, KeyRound, Mail, RotateCw, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import {
  BotanicalWavesBackdrop,
  ResetSecurityShieldIllustration,
} from "@/components/illustrations/HealthcareIllustrations";
import {
  AnimatedButton,
  AnimatedCard,
  AnimatedInput,
  SuccessCheckmark,
} from "@/components/motion/MotionPrimitives";

function EmailVerificationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [token, setToken] = useState("");
  const [resendEmail, setResendEmail] = useState("");
  const [showResend, setShowResend] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    const urlToken = searchParams.get("token");
    if (urlToken) setToken(urlToken);
  }, [searchParams]);

  const handleVerify = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    setInfoMessage(null);
    setIsVerifying(true);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verification failed.");
        return;
      }
      setIsVerified(true);
    } catch {
      setError("Network error while verifying email.");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setIsResending(true);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resendEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to resend verification email.");
        return;
      }
      if (data.devVerificationToken) {
        setToken(data.devVerificationToken);
        setInfoMessage("Local dev preview: your verification token is pre-filled below.");
      } else {
        setInfoMessage(data.message || "Verification link dispatched if eligible.");
      }
      setShowResend(false);
    } catch {
      setError("Network error while resending verification.");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#F5FCFD] dark:bg-[#081A23] flex flex-col justify-between px-5 py-6 overflow-x-hidden select-none">
      <BotanicalWavesBackdrop />

      <div className="relative z-10 max-w-md w-full mx-auto flex items-center justify-between">
        <Link
          href="/register"
          className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] text-[#102B3B] dark:text-[#EBF9FA] shadow-card"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <Logo size="sm" showText={true} />
        <div className="w-10" aria-hidden="true" />
      </div>

      <div className="relative z-10 max-w-md w-full mx-auto my-auto space-y-5 py-4 text-center">
        <ResetSecurityShieldIllustration />

        <div className="space-y-1">
          <h1 className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
            Verify Your Email
          </h1>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] max-w-xs mx-auto">
            Confirm your email address using the one-time verification token.
          </p>
        </div>

        {isVerified ? (
          <AnimatedCard className="p-6 text-center space-y-4">
            <SuccessCheckmark size={58} />
            <div className="space-y-1">
              <h2 className="text-base font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
                Email Verified Successfully!
              </h2>
              <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2]">
                Your identity is verified. Sign in to continue onboarding or access your workspace.
              </p>
            </div>
            <AnimatedButton variant="gradient" size="lg" onClick={() => router.push("/login")} className="w-full">
              <span>Sign In to Continue</span>
              <ArrowRight className="h-4 w-4" />
            </AnimatedButton>
          </AnimatedCard>
        ) : (
          <AnimatedCard className="p-5 sm:p-6 space-y-4 text-left">
            {error && (
              <div className="p-3 rounded-2xl bg-[#EF5350]/12 border border-[#EF5350]/40 text-[#C62828] dark:text-[#FF8A80] text-xs font-semibold">
                {error}
              </div>
            )}
            {infoMessage && (
              <div className="p-3 rounded-2xl bg-[#4DBD75]/15 border border-[#4DBD75]/40 text-[#227D44] dark:text-[#7CE0A0] text-xs font-semibold">
                {infoMessage}
              </div>
            )}

            <form onSubmit={handleVerify} className="space-y-3.5">
              <AnimatedInput
                id="verify-token"
                label="Verification Token"
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste verification token"
                icon={<KeyRound className="h-4 w-4" />}
              />

              <AnimatedButton
                type="submit"
                variant="gradient"
                size="lg"
                loading={isVerifying}
                disabled={!token}
                className="w-full"
              >
                <span>{isVerifying ? "Verifying..." : "Confirm & Verify Email"}</span>
                {!isVerifying && <ArrowRight className="h-4 w-4" />}
              </AnimatedButton>
            </form>

            <div className="text-center">
              <button
                type="button"
                onClick={() => setShowResend(!showResend)}
                className="text-xs font-extrabold text-[#008C95] dark:text-[#10BDB9] inline-flex items-center gap-1.5 hover:underline"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>Resend Verification Email</span>
              </button>
            </div>

            {showResend && (
              <form onSubmit={handleResend} className="pt-3 border-t border-[#CBEAEC] dark:border-[#173B4B] space-y-2.5">
                <AnimatedInput
                  type="email"
                  required
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="Enter registered email"
                  icon={<Mail className="h-4 w-4" />}
                />
                <AnimatedButton
                  type="submit"
                  variant="secondary"
                  size="sm"
                  loading={isResending}
                  disabled={!resendEmail}
                  className="w-full rounded-xl"
                >
                  Send Verification Link
                </AnimatedButton>
              </form>
            )}
          </AnimatedCard>
        )}

        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#4F6B7A] dark:text-[#8EB7C2]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#008C95] dark:text-[#10BDB9]" />
          <span>Verified emails are required prior to signing in</span>
        </div>
      </div>

      <div className="relative z-10 text-center pb-2">
        <Link href="/login" className="text-xs font-extrabold text-[#008C95] dark:text-[#10BDB9] hover:underline">
          Return to Log In
        </Link>
      </div>
    </div>
  );
}

export default function EmailVerificationPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5FCFD] dark:bg-[#081A23]" />}>
      <EmailVerificationContent />
    </Suspense>
  );
}
