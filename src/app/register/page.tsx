"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import {
  BotanicalWavesBackdrop,
  SeniorWomanSignupIllustration,
} from "@/components/illustrations/HealthcareIllustrations";
import {
  AnimatedButton,
  AnimatedInput,
  AnimatedProgress,
  SuccessCheckmark,
} from "@/components/motion/MotionPrimitives";
import { PUBLIC_ACCOUNT_TYPES, type AccountTypeOption } from "@/lib/role-catalog";
import { MOTION_EASING } from "@/lib/motion";

function computeStrength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score += 25;
  if (/[A-Z]/.test(pw)) score += 25;
  if (/[0-9]/.test(pw)) score += 25;
  if (/[^A-Za-z0-9]/.test(pw)) score += 25;
  return score;
}

export default function RegisterPage() {
  const [selectedType, setSelectedType] = useState<AccountTypeOption>(
    PUBLIC_ACCOUNT_TYPES.find((t) => t.id === "staff") || PUBLIC_ACCOUNT_TYPES[0]
  );
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    organizationSlug: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    accountStatus: string;
    organizationName: string | null;
    email: string;
    devVerificationToken?: string;
  } | null>(null);

  const pwStrength = useMemo(() => computeStrength(form.password), [form.password]);
  const strengthLabel =
    pwStrength >= 100
      ? "Strong password"
      : pwStrength >= 50
      ? "Moderate — add uppercase, digit, and symbol"
      : form.password.length > 0
      ? "Weak — use at least 8 characters"
      : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          password: form.password,
          requestedAccountType: selectedType.id,
          organizationSlug: form.organizationSlug,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }
      setResult({
        accountStatus: data.accountStatus || "pending_approval",
        organizationName: data.organizationName || null,
        email: form.email,
        devVerificationToken: data.devVerificationToken,
      });
    } catch {
      setError("Unable to reach registration service.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#F5FCFD] dark:bg-[#081A23] px-5 py-6 overflow-x-hidden select-none">
      <BotanicalWavesBackdrop />

      {/* Top Navigation */}
      <div className="relative z-10 max-w-md mx-auto flex items-center justify-between mb-3">
        <Link
          href="/login"
          aria-label="Back to login"
          className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] text-[#102B3B] dark:text-[#EBF9FA] hover:bg-[#DDF7F8] transition-colors shadow-card"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <Logo size="sm" showText={true} />
        <div className="w-10" aria-hidden="true" />
      </div>

      <div className="relative z-10 max-w-md mx-auto pb-8">
        <AnimatePresence mode="wait">
          {result ? (
            <motion.div
              key="register-success"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: MOTION_EASING.smooth }}
              className="mt-4 p-6 rounded-[28px] bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] shadow-soft text-center space-y-4"
            >
              <SuccessCheckmark size={60} />

              <div className="space-y-1.5">
                <h1 className="text-xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                  Account Created!
                </h1>
                <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] leading-relaxed">
                  Verify <strong>{result.email}</strong> to activate your account. Privileged workspace roles require NGO Administrator approval or NGO verification.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] border border-[#CBEAEC] dark:border-[#173B4B] text-left text-xs space-y-1">
                <p className="flex items-center gap-1.5 font-extrabold text-[#006C78] dark:text-[#10BDB9]">
                  <Clock className="h-3.5 w-3.5" />
                  Status: Pending Email Verification / Approval
                </p>
                {result.organizationName && (
                  <p className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">
                    Requested Organization: <strong>{result.organizationName}</strong>
                  </p>
                )}
              </div>

              {result.devVerificationToken && (
                <div className="p-3 rounded-2xl bg-[#DDF7F8] dark:bg-[#123341] border border-[#10BDB9]/40 text-xs space-y-2">
                  <p className="font-semibold text-[#006C78] dark:text-[#10BDB9]">
                    Local server preview — verify your email directly:
                  </p>
                  <Link
                    href={`/email-verification?token=${encodeURIComponent(result.devVerificationToken)}`}
                    className="block"
                  >
                    <AnimatedButton variant="gradient" size="sm" className="w-full rounded-xl">
                      Verify Email Now →
                    </AnimatedButton>
                  </Link>
                </div>
              )}

              <div className="space-y-2 pt-1">
                <Link href="/email-verification" className="block">
                  <AnimatedButton variant="gradient" size="md" className="w-full rounded-2xl">
                    Go to Email Verification
                  </AnimatedButton>
                </Link>
                <Link href="/login" className="block">
                  <AnimatedButton variant="outline" size="sm" className="w-full rounded-2xl">
                    Return to Log In
                  </AnimatedButton>
                </Link>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="register-form"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: MOTION_EASING.smooth }}
              className="space-y-4"
            >
              {/* Reference Header & Elderly Woman Illustration */}
              <div className="text-center space-y-1">
                <SeniorWomanSignupIllustration />
                <h1 className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
                  Create Account
                </h1>
                <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2]">
                  Join ElderCare OS and coordinate compassionate elderly care
                </p>
              </div>

              {/* NGO Onboarding Quick Links Matching Visual Identity */}
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/ngo-application"
                  className="p-2.5 rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] hover:border-[#008C95] transition-all flex items-center gap-2 shadow-card"
                >
                  <div className="h-8 w-8 rounded-xl bg-[#DDF7F8] dark:bg-[#123341] text-[#008C95] dark:text-[#10BDB9] flex items-center justify-center shrink-0">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-extrabold text-[#102B3B] dark:text-[#EBF9FA] block truncate">
                      Register NGO
                    </span>
                    <span className="text-[10px] text-[#4F6B7A] dark:text-[#8EB7C2] block truncate">
                      Existing organization
                    </span>
                  </div>
                </Link>
                <Link
                  href="/accept-invitation"
                  className="p-2.5 rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] hover:border-[#008C95] transition-all flex items-center gap-2 shadow-card"
                >
                  <div className="h-8 w-8 rounded-xl bg-[#4DBD75]/15 text-[#4DBD75] flex items-center justify-center shrink-0">
                    <UserPlus className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-extrabold text-[#102B3B] dark:text-[#EBF9FA] block truncate">
                      Join Existing NGO
                    </span>
                    <span className="text-[10px] text-[#4F6B7A] dark:text-[#8EB7C2] block truncate">
                      Use invite link
                    </span>
                  </div>
                </Link>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-3 rounded-2xl bg-[#EF5350]/12 border border-[#EF5350]/40 text-xs font-semibold text-[#C62828] dark:text-[#FF8A80]"
                  >
                    {error}
                  </motion.div>
                )}

                <AnimatedInput
                  id="reg-name"
                  type="text"
                  required
                  placeholder="Full Name"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  icon={<User className="h-4 w-4" />}
                />

                <AnimatedInput
                  id="reg-email"
                  type="email"
                  required
                  placeholder="Email address"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  icon={<Mail className="h-4 w-4" />}
                />

                <AnimatedInput
                  id="reg-phone"
                  type="tel"
                  required
                  placeholder="Phone Number"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  icon={<Phone className="h-4 w-4" />}
                />

                {/* Requested Role Selector (Approval-gated, never grants privileged access) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] px-3.5 py-2 shadow-card">
                    <label
                      htmlFor="reg-role"
                      className="block text-[10px] font-bold uppercase tracking-wider text-[#4F6B7A] dark:text-[#8EB7C2]"
                    >
                      Requested Account Type
                    </label>
                    <select
                      id="reg-role"
                      value={selectedType.id}
                      onChange={(e) => {
                        const found = PUBLIC_ACCOUNT_TYPES.find((t) => t.id === e.target.value);
                        if (found) setSelectedType(found);
                      }}
                      className="w-full bg-transparent text-xs font-bold text-[#102B3B] dark:text-[#EBF9FA] pt-0.5 focus:outline-none"
                    >
                      {PUBLIC_ACCOUNT_TYPES.map((opt) => (
                        <option key={opt.id} value={opt.id} className="text-[#102B3B]">
                          {opt.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <AnimatedInput
                    id="reg-org"
                    type="text"
                    placeholder="NGO Code (optional)"
                    value={form.organizationSlug}
                    onChange={(e) => setForm({ ...form, organizationSlug: e.target.value })}
                    icon={<Building2 className="h-4 w-4" />}
                  />
                </div>

                <AnimatedInput
                  id="reg-pw"
                  togglePassword
                  required
                  placeholder="Password (min 8 chars)"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  icon={<Lock className="h-4 w-4" />}
                />

                {form.password.length > 0 && (
                  <div className="px-1 space-y-1">
                    <AnimatedProgress value={pwStrength} max={100} className="h-1.5" />
                    <div className="flex items-center justify-between text-[10px] font-bold">
                      <span className="text-[#4F6B7A] dark:text-[#8EB7C2]">{strengthLabel}</span>
                      <span className="text-[#008C95] dark:text-[#10BDB9]">{pwStrength}%</span>
                    </div>
                  </div>
                )}

                <AnimatedInput
                  id="reg-confirm-pw"
                  togglePassword
                  required
                  placeholder="Confirm Password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  error={
                    form.confirmPassword.length > 0 && form.confirmPassword !== form.password
                      ? "Passwords do not match"
                      : null
                  }
                  icon={<ShieldCheck className="h-4 w-4" />}
                />

                <AnimatedButton
                  type="submit"
                  variant="gradient"
                  size="lg"
                  loading={submitting}
                  className="w-full mt-2"
                >
                  <span>{submitting ? "Creating Account..." : "Create Account"}</span>
                  {!submitting && <ArrowRight className="h-4 w-4" />}
                </AnimatedButton>
              </form>

              <p className="text-center text-xs text-[#4F6B7A] dark:text-[#8EB7C2] pt-2">
                Already have an account?{" "}
                <Link href="/login" className="font-extrabold text-[#008C95] dark:text-[#10BDB9] hover:underline">
                  Log In
                </Link>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
