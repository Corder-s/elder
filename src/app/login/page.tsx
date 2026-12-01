"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, ChevronLeft, Lock, Mail } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import {
  BotanicalWavesBackdrop,
  SeniorSmartphoneLoginIllustration,
} from "@/components/illustrations/HealthcareIllustrations";
import { AnimatedButton, AnimatedInput } from "@/components/motion/MotionPrimitives";
import { useAuth } from "@/context/AuthContext";
import { MOTION_EASING } from "@/lib/motion";

const REMEMBERED_EMAIL_KEY = "eldercare_remembered_email";

export default function LoginPage() {
  const router = useRouter();
  const { refreshSession } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBERED_EMAIL_KEY);
      if (saved) {
        setEmail(saved);
        setRememberMe(true);
      }
    } catch {}
  }, []);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNeedsVerification(false);
    setIsLoading(true);
    try {
      try {
        if (rememberMe && email.trim()) {
          localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim());
        } else {
          localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        }
      } catch {}

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.requiresVerification) {
          setNeedsVerification(true);
        }
        setError(data.error || "Invalid email or password");
        return;
      }

      await refreshSession();
      const rawRedirect =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("redirect") || ""
          : "";
      const safeRedirect =
        rawRedirect.startsWith("/") && !rawRedirect.startsWith("//") && !rawRedirect.startsWith("/platform")
          ? rawRedirect
          : "";

      if (data.user?.isPlatformAdmin) {
        router.replace(data.mfaRequired || data.mfaSetupRequired ? "/platform/mfa" : "/platform/overview");
      } else if ((data.memberships || []).length > 1) {
        router.replace("/role-selection");
      } else if (safeRedirect && (safeRedirect === "/ngo-application" || safeRedirect === "/application-status")) {
        router.replace(safeRedirect);
      } else if (!data.session?.activeOrgId) {
        const appRes = await fetch("/api/ngo-applications", { cache: "no-store" });
        const appData = appRes.ok ? await appRes.json() : null;
        if ((appData?.applications || []).length > 0) {
          router.replace("/application-status");
        } else {
          router.replace("/pending-approval");
        }
      } else {
        router.replace(safeRedirect || "/");
      }
    } catch {
      setError("Unable to reach authentication server.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#F5FCFD] dark:bg-[#081A23] flex flex-col justify-between px-5 py-6 overflow-x-hidden select-none">
      <BotanicalWavesBackdrop />

      {/* Top Back & Badge */}
      <div className="relative z-10 w-full max-w-md mx-auto flex items-center justify-between">
        <Link
          href="/welcome"
          aria-label="Back to welcome screen"
          className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] text-[#102B3B] dark:text-[#EBF9FA] hover:bg-[#DDF7F8] transition-colors shadow-card"
        >
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <Logo size="sm" showText={true} />
        <div className="w-10" aria-hidden="true" />
      </div>

      {/* Main Login Form */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: MOTION_EASING.smooth }}
        className="relative z-10 w-full max-w-md mx-auto my-auto space-y-5 py-4"
      >
        <div className="text-center space-y-1.5">
          <SeniorSmartphoneLoginIllustration />
          <h1 className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
            Welcome Back
          </h1>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2]">
            Sign in to your ElderCare OS account
          </p>
        </div>

        <form onSubmit={handleSignIn} className="space-y-3.5">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3.5 rounded-2xl bg-[#EF5350]/12 border border-[#EF5350]/40 text-[#C62828] dark:text-[#FF8A80] text-xs font-semibold space-y-1"
            >
              <p>{error}</p>
              {needsVerification && (
                <Link href="/email-verification" className="underline font-extrabold block">
                  Verify Email Address →
                </Link>
              )}
            </motion.div>
          )}

          <AnimatedInput
            id="login-email"
            type="email"
            required
            autoComplete="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            icon={<Mail className="h-4 w-4" />}
          />

          <AnimatedInput
            id="login-password"
            togglePassword
            required
            autoComplete="current-password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            icon={<Lock className="h-4 w-4" />}
          />

          <div className="flex items-center justify-between px-1 pt-0.5">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#4F6B7A] dark:text-[#8EB7C2] cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded accent-[#008C95] cursor-pointer"
              />
              <span>Remember Me</span>
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-extrabold text-[#008C95] dark:text-[#10BDB9] hover:underline"
            >
              Forgot Password?
            </Link>
          </div>

          <AnimatedButton
            type="submit"
            variant="gradient"
            size="lg"
            loading={isLoading}
            className="w-full mt-1"
          >
            <span>{isLoading ? "Signing In..." : "Log In"}</span>
            {!isLoading && <ArrowRight className="h-4 w-4" />}
          </AnimatedButton>
        </form>

        {/* SaaS Onboarding Quick Navigation */}
        <div className="space-y-3 pt-1">
          <div className="relative flex items-center justify-center">
            <div className="border-t border-[#CBEAEC] dark:border-[#173B4B] w-full" />
            <span className="bg-[#F5FCFD] dark:bg-[#081A23] px-3 text-[11px] font-bold text-[#4F6B7A] dark:text-[#8EB7C2] relative whitespace-nowrap">
              NGO &amp; Workspace Options
            </span>
            <div className="border-t border-[#CBEAEC] dark:border-[#173B4B] w-full" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/ngo-application"
              className="h-10 rounded-2xl border border-[#CBEAEC] dark:border-[#173B4B] bg-white dark:bg-[#0E2530] hover:bg-[#DDF7F8]/60 dark:hover:bg-[#123341] transition-all flex items-center justify-center text-xs font-bold text-[#006C78] dark:text-[#10BDB9] shadow-card"
            >
              Register Existing NGO
            </Link>
            <Link
              href="/accept-invitation"
              className="h-10 rounded-2xl border border-[#CBEAEC] dark:border-[#173B4B] bg-white dark:bg-[#0E2530] hover:bg-[#DDF7F8]/60 dark:hover:bg-[#123341] transition-all flex items-center justify-center text-xs font-bold text-[#006C78] dark:text-[#10BDB9] shadow-card"
            >
              Join Existing NGO
            </Link>
          </div>
        </div>
      </motion.div>

      {/* Bottom Sign Up Link */}
      <div className="relative z-10 text-center pb-2 space-y-1">
        <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2]">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="font-extrabold text-[#008C95] dark:text-[#10BDB9] hover:underline">
            Create Account
          </Link>
        </p>
        <p className="text-[11px] text-[#4F6B7A]/80 dark:text-[#8EB7C2]/80">
          <Link href="/platform/login" className="hover:underline">
            Platform Owner Console
          </Link>
        </p>
      </div>
    </div>
  );
}
