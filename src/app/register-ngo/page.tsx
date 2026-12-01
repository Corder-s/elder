"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Building2, KeyRound, LogIn, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { BotanicalWavesBackdrop } from "@/components/illustrations/HealthcareIllustrations";
import { AnimatedButton, AnimatedCard } from "@/components/motion/MotionPrimitives";

export default function RegisterNGORedirectPage() {
  return (
    <div className="relative min-h-screen bg-[#F5FCFD] dark:bg-[#081A23] flex flex-col items-center justify-center px-5 py-10 overflow-x-hidden select-none">
      <BotanicalWavesBackdrop />

      <div className="relative z-10 max-w-md w-full space-y-5">
        <div className="flex justify-center">
          <Logo size="md" showText={true} />
        </div>

        <AnimatedCard className="p-6 sm:p-7 text-center space-y-5">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-[#DDF7F8] dark:bg-[#123341] text-[#008C95] dark:text-[#10BDB9] flex items-center justify-center shadow-card">
            <ShieldCheck className="h-7 w-7" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
              Hybrid NGO Onboarding
            </h1>
            <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] leading-relaxed">
              Apply to onboard your existing NGO after verifying your representative account, or join an already-provisioned organization via invitation.
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            <Link href="/ngo-application" className="block">
              <AnimatedButton variant="gradient" size="lg" className="w-full text-xs">
                <Building2 className="h-4 w-4" />
                <span>Apply for NGO Workspace</span>
              </AnimatedButton>
            </Link>
            <Link href="/accept-invitation" className="block">
              <AnimatedButton variant="outline" size="md" className="w-full rounded-2xl text-xs">
                <KeyRound className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" />
                <span>Accept Organization Invitation</span>
              </AnimatedButton>
            </Link>
            <Link href="/login" className="block">
              <AnimatedButton variant="ghost" size="sm" className="w-full text-xs">
                <ArrowLeft className="h-3.5 w-3.5" />
                <LogIn className="h-3.5 w-3.5" />
                <span>Return to Log In</span>
              </AnimatedButton>
            </Link>
          </div>
        </AnimatedCard>
      </div>
    </div>
  );
}
