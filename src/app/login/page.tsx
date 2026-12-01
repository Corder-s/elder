"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  Mail,
  Lock,
  Eye,
  EyeOff,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const router = useRouter();
  const { refreshSession } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNeedsVerification(false);
    setIsLoading(true);
    try {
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
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col justify-between px-6 py-6 max-w-md mx-auto select-none relative overflow-hidden">
      {/* Background Soft Purple Wavy Accents matching Reference Screen 2 */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-[#E6F4F3] to-transparent rounded-full blur-3xl pointer-events-none -mr-20 -mt-20 opacity-70" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-tr from-[#E6F4F3] to-transparent rounded-full blur-3xl pointer-events-none -ml-20 -mb-20 opacity-70" />

      {/* Top Left Back Navigation Arrow matching Reference Screen 2 */}
      <div className="relative z-10 flex items-center justify-between">
        <Link
          href="/welcome"
          className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white border border-[#DCE4EA] text-[#172B3A] hover:bg-[#E6F4F3] transition-colors shadow-2xs"
        >
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <span className="text-[11px] font-bold text-[#123B4A] uppercase tracking-wider bg-[#E6F4F3] px-3 py-1 rounded-full">
          Secure Login
        </span>
      </div>

      {/* Main Login Form Container */}
      <div className="relative z-10 my-auto space-y-5 pt-3">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <Logo size="lg" showText={true} className="mb-3" />
          <h2 className="text-2xl font-black text-[#172B3A] flex items-center gap-1.5">
            <span>Welcome Back</span>
            <span className="text-xl">👋</span>
          </h2>
          <p className="text-xs text-[#556B7A] mt-1">
            Sign in to continue to ElderCare OS
          </p>
        </div>

        {/* Form Inputs matching Reference Screen 2 */}
        <form onSubmit={handleSignIn} className="space-y-3.5">
          {error && (
            <div className="p-3 rounded-2xl bg-[#FFE4E6] border border-[#FDA4AF] text-[#E11D48] text-xs font-semibold space-y-1">
              <p>{error}</p>
              {needsVerification && (
                <Link href="/email-verification" className="underline font-bold block">
                  Verify Email Address →
                </Link>
              )}
            </div>
          )}
          {/* Email */}
          <div className="relative flex items-center">
            <Mail className="absolute left-3.5 h-4 w-4 text-[#556B7A] pointer-events-none" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="w-full h-12 rounded-2xl border border-[#DCE4EA] bg-white pl-10 pr-4 text-xs font-medium text-[#172B3A] placeholder:text-[#556B7A]/70 focus:outline-none focus:ring-2 focus:ring-[#123B4A] focus:border-[#123B4A] shadow-2xs"
            />
          </div>

          {/* Password */}
          <div className="relative flex items-center">
            <Lock className="absolute left-3.5 h-4 w-4 text-[#556B7A] pointer-events-none" />
            <input
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full h-12 rounded-2xl border border-[#DCE4EA] bg-white pl-10 pr-11 text-xs font-medium text-[#172B3A] placeholder:text-[#556B7A]/70 focus:outline-none focus:ring-2 focus:ring-[#123B4A] focus:border-[#123B4A] shadow-2xs"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 text-[#556B7A] hover:text-[#172B3A]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {/* Forgot Password link matching Reference Screen 2 */}
          <div className="flex justify-end pt-0.5">
            <Link
              href="/forgot-password"
              className="text-xs font-bold text-[#123B4A] hover:underline"
            >
              Forgot Password?
            </Link>
          </div>

          {/* Healthcare Slate-Teal Sign In Button */}
          <Button
            type="submit"
            disabled={isLoading}
            className="w-full h-12 bg-gradient-to-r from-[#123B4A] to-[#168C83] hover:opacity-95 text-white font-bold text-sm rounded-2xl shadow-soft transition-all"
          >
            {isLoading ? "Signing In..." : "Sign In"}
          </Button>
        </form>

        {/* App-First Workspace Quick Actions */}
        <div className="relative flex items-center justify-center my-3">
          <div className="border-t border-[#DCE4EA] w-full" />
          <span className="bg-[#F5F7FA] px-3 text-xs font-semibold text-[#556B7A] relative">
            or continue onboarding
          </span>
          <div className="border-t border-[#DCE4EA] w-full" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/ngo-application"
            className="h-11 rounded-2xl border border-[#DCE4EA] bg-white hover:bg-[#E6F4F3]/60 transition-all flex items-center justify-center text-xs font-bold text-[#123B4A] shadow-2xs"
          >
            Register Your NGO
          </Link>
          <Link
            href="/accept-invitation"
            className="h-11 rounded-2xl border border-[#DCE4EA] bg-white hover:bg-[#E6F4F3]/60 transition-all flex items-center justify-center text-xs font-bold text-[#123B4A] shadow-2xs"
          >
            Join Existing NGO
          </Link>
          <Link
            href="/application-status"
            className="h-10 rounded-xl border border-[#DCE4EA] bg-white hover:bg-[#E6F4F3]/60 transition-all flex items-center justify-center text-[11px] font-semibold text-[#556B7A]"
          >
            Application Status
          </Link>
          <Link
            href="/platform/login"
            className="h-10 rounded-xl border border-[#DCE4EA] bg-white hover:bg-[#E6F4F3]/60 transition-all flex items-center justify-center text-[11px] font-semibold text-[#556B7A]"
          >
            Platform Owner
          </Link>
        </div>
      </div>

      {/* Footer matching Reference Screen 2 */}
      <div className="relative z-10 text-center pt-4">
        <p className="text-xs text-[#556B7A]">
          Don't have an account?{" "}
          <Link href="/register" className="font-bold text-[#123B4A] hover:underline">
            Register Now
          </Link>
        </p>
      </div>
    </div>
  );
}
