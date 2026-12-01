"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, KeyRound, Lock, RefreshCw, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import {
  BotanicalWavesBackdrop,
  ResetSecurityShieldIllustration,
} from "@/components/illustrations/HealthcareIllustrations";
import {
  AnimatedButton,
  AnimatedInput,
  AnimatedProgress,
  SuccessCheckmark,
} from "@/components/motion/MotionPrimitives";
import { MOTION_EASING } from "@/lib/motion";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [countdown, setCountdown] = useState(56);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const urlToken = searchParams.get("token");
    if (urlToken) setToken(urlToken);
  }, [searchParams]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const strength =
    (password.length >= 8 ? 25 : 0) +
    (/[A-Z]/.test(password) ? 25 : 0) +
    (/[0-9]/.test(password) ? 25 : 0) +
    (/[^A-Za-z0-9]/.test(password) ? 25 : 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!token.trim()) {
      setError("Verification token is required.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token.trim(), newPassword: password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to reset password.");
        return;
      }
      setIsSuccess(true);
    } catch {
      setError("Network error while resetting password.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#F5FCFD] dark:bg-[#081A23] flex flex-col justify-between px-5 py-6 overflow-x-hidden select-none">
      <BotanicalWavesBackdrop />

      {/* Top Navigation */}
      <div className="relative z-10 w-full max-w-md mx-auto flex items-center justify-between">
        <Link
          href="/forgot-password"
          aria-label="Back to forgot password"
          className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] text-[#102B3B] dark:text-[#EBF9FA] hover:bg-[#DDF7F8] transition-colors shadow-card"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <Logo size="sm" showText={true} />
        <div className="w-10" aria-hidden="true" />
      </div>

      {/* Main Content */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: MOTION_EASING.smooth }}
        className="relative z-10 w-full max-w-md mx-auto my-auto space-y-4 py-4 text-center"
      >
        <ResetSecurityShieldIllustration />

        <div className="space-y-1">
          <h1 className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
            Reset Password
          </h1>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] max-w-xs mx-auto">
            Enter your one-time recovery token and set a strong new password.
          </p>
        </div>

        {isSuccess ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-6 rounded-[28px] bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] shadow-soft space-y-4"
          >
            <SuccessCheckmark size={60} />
            <div className="space-y-1">
              <h2 className="text-base font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
                Password Updated!
              </h2>
              <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] leading-relaxed">
                Your credentials were updated and previous active sessions were securely revoked.
              </p>
            </div>
            <AnimatedButton
              variant="gradient"
              size="lg"
              onClick={() => router.push("/login")}
              className="w-full"
            >
              <span>Return to Log In</span>
              <ArrowRight className="h-4 w-4" />
            </AnimatedButton>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5 text-left">
            {error && (
              <div className="p-3 rounded-2xl bg-[#EF5350]/12 border border-[#EF5350]/40 text-xs font-semibold text-[#C62828] dark:text-[#FF8A80]">
                {error}
              </div>
            )}

            <AnimatedInput
              id="reset-token"
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste recovery token from email"
              icon={<KeyRound className="h-4 w-4" />}
            />

            <div className="text-center text-xs">
              <span className="text-[#4F6B7A] dark:text-[#8EB7C2]">Didn&apos;t receive a token? </span>
              {countdown > 0 ? (
                <span className="font-bold text-[#008C95] dark:text-[#10BDB9]">
                  Resend available in ({countdown}s)
                </span>
              ) : (
                <Link
                  href="/forgot-password"
                  className="inline-flex items-center gap-1 font-extrabold text-[#008C95] dark:text-[#10BDB9] hover:underline"
                >
                  <RefreshCw className="h-3 w-3" /> Request New Link
                </Link>
              )}
            </div>

            <AnimatedInput
              id="reset-new-pw"
              togglePassword
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New Password"
              icon={<Lock className="h-4 w-4" />}
            />

            {password.length > 0 && (
              <div className="px-1 space-y-1">
                <AnimatedProgress value={strength} max={100} className="h-1.5" />
                <p className="text-[10px] font-bold text-[#4F6B7A] dark:text-[#8EB7C2]">
                  Password strength: {strength}%
                </p>
              </div>
            )}

            <AnimatedInput
              id="reset-confirm-pw"
              togglePassword
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm New Password"
              error={
                confirmPassword.length > 0 && confirmPassword !== password
                  ? "Passwords do not match"
                  : null
              }
              icon={<ShieldCheck className="h-4 w-4" />}
            />

            <AnimatedButton
              type="submit"
              variant="gradient"
              size="lg"
              loading={isLoading}
              disabled={!token || !password || !confirmPassword}
              className="w-full mt-1"
            >
              <span>{isLoading ? "Updating..." : "Reset Password"}</span>
              {!isLoading && <ArrowRight className="h-4 w-4" />}
            </AnimatedButton>
          </form>
        )}
      </motion.div>

      <div className="relative z-10 text-center pb-2">
        <Link href="/login" className="text-xs font-extrabold text-[#008C95] dark:text-[#10BDB9] hover:underline">
          Back to Log In
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5FCFD] dark:bg-[#081A23]" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
