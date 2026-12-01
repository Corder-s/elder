"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Mail, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import {
  BotanicalWavesBackdrop,
  ForgotPasswordThoughtIllustration,
} from "@/components/illustrations/HealthcareIllustrations";
import {
  AnimatedButton,
  AnimatedInput,
  SuccessCheckmark,
} from "@/components/motion/MotionPrimitives";
import { MOTION_EASING } from "@/lib/motion";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devResetToken, setDevResetToken] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setDevResetToken(null);
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to process password recovery request.");
        return;
      }
      if (data.devResetToken) {
        setDevResetToken(data.devResetToken);
      }
      setIsSubmitted(true);
    } catch {
      setError("Network error while requesting password recovery.");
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
          href="/login"
          aria-label="Back to login"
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
        className="relative z-10 w-full max-w-md mx-auto my-auto space-y-5 py-4 text-center"
      >
        <ForgotPasswordThoughtIllustration />

        <div className="space-y-1.5">
          <h1 className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
            Forgot Password
          </h1>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] max-w-xs mx-auto leading-relaxed">
            No worries! Enter your registered email address and we&apos;ll send secure recovery instructions.
          </p>
        </div>

        {isSubmitted ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-6 rounded-[28px] bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] shadow-soft space-y-4 text-center"
          >
            <SuccessCheckmark size={56} />
            <div className="space-y-1">
              <h2 className="text-base font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
                Recovery Request Received
              </h2>
              <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] leading-relaxed">
                If an active account exists for <strong>{email}</strong>, a one-time recovery link has been dispatched.
              </p>
            </div>

            {devResetToken && (
              <div className="p-3 rounded-2xl bg-[#DDF7F8] dark:bg-[#123341] border border-[#10BDB9]/40 text-xs space-y-2">
                <p className="font-semibold text-[#006C78] dark:text-[#10BDB9]">
                  Local dev preview (no SMTP): continue directly to reset
                </p>
                <Link href={`/reset-password?token=${encodeURIComponent(devResetToken)}`} className="block">
                  <AnimatedButton variant="gradient" size="sm" className="w-full rounded-xl">
                    Continue to Reset Password →
                  </AnimatedButton>
                </Link>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <Link
                href={devResetToken ? `/reset-password?token=${encodeURIComponent(devResetToken)}` : "/reset-password"}
                className="block"
              >
                <AnimatedButton variant="gradient" size="md" className="w-full rounded-2xl">
                  <span>Enter Recovery Token</span>
                  <ArrowRight className="h-4 w-4" />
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
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-2xl bg-[#EF5350]/12 border border-[#EF5350]/40 text-xs font-semibold text-[#C62828] dark:text-[#FF8A80]">
                {error}
              </div>
            )}

            <AnimatedInput
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter registered email"
              icon={<Mail className="h-4 w-4" />}
            />

            <AnimatedButton
              type="submit"
              variant="gradient"
              size="lg"
              loading={isLoading}
              disabled={!email}
              className="w-full"
            >
              <span>{isLoading ? "Sending Recovery..." : "Send Recovery Link"}</span>
              {!isLoading && <ArrowRight className="h-4 w-4" />}
            </AnimatedButton>

            {/* Animated Envelope Information Card Matching Screen 4 */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="p-4 rounded-3xl bg-white/95 dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] shadow-card space-y-2"
            >
              <motion.div
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                className="mx-auto h-10 w-10 rounded-2xl bg-[#4DBD75]/15 text-[#4DBD75] flex items-center justify-center"
              >
                <Mail className="h-5 w-5" />
              </motion.div>
              <p className="text-xs font-semibold text-[#4F6B7A] dark:text-[#8EB7C2] max-w-xs mx-auto">
                We&apos;ll send a secure, time-limited recovery link to your registered email address.
              </p>
            </motion.div>
          </form>
        )}
      </motion.div>

      <div className="relative z-10 text-center pb-2">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#4F6B7A] dark:text-[#8EB7C2]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#008C95] dark:text-[#10BDB9]" />
          <span>Protected recovery flow • Account existence is never disclosed</span>
        </div>
      </div>
    </div>
  );
}
