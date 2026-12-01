"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Home, Lock, ShieldAlert } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { BotanicalWavesBackdrop } from "@/components/illustrations/HealthcareIllustrations";
import { AnimatedButton, AnimatedCard } from "@/components/motion/MotionPrimitives";

export default function UnauthorizedPage() {
  return (
    <div className="relative min-h-screen bg-[#F5FCFD] dark:bg-[#081A23] flex flex-col justify-between px-5 py-6 overflow-x-hidden select-none">
      <BotanicalWavesBackdrop />

      <div className="relative z-10 max-w-md w-full mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] text-[#102B3B] dark:text-[#EBF9FA] shadow-card"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <Logo size="sm" showText={true} />
        <div className="w-10" aria-hidden="true" />
      </div>

      <div className="relative z-10 max-w-md w-full mx-auto my-auto space-y-5 text-center py-4">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-[#EF5350]/12 border border-[#EF5350]/30 text-[#EF5350] shadow-soft">
          <Lock className="h-9 w-9" />
        </div>

        <div className="space-y-1.5">
          <span className="inline-block text-[10px] font-extrabold text-[#EF5350] uppercase tracking-wider bg-[#EF5350]/12 px-3 py-1 rounded-full">
            Access Restricted
          </span>
          <h1 className="text-2xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
            Access Denied
          </h1>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] max-w-xs mx-auto leading-relaxed">
            Your active workspace role does not have permission to view this clinical or administrative module.
          </p>
        </div>

        <AnimatedCard className="p-5 text-left space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
            <ShieldAlert className="h-4 w-4 text-[#EF5350]" />
            <span>Server-Side Role Enforcement</span>
          </div>
          <p className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2] leading-relaxed">
            Medical histories, admissions, and financial records are restricted strictly to authorized roles inside your active NGO workspace.
          </p>
        </AnimatedCard>

        <div className="space-y-2">
          <Link href="/" className="block">
            <AnimatedButton variant="gradient" size="lg" className="w-full">
              <Home className="h-4 w-4" />
              <span>Return to Dashboard</span>
            </AnimatedButton>
          </Link>
          <Link href="/login" className="block">
            <AnimatedButton variant="outline" size="md" className="w-full rounded-2xl text-xs">
              Switch Account
            </AnimatedButton>
          </Link>
        </div>
      </div>

      <div className="relative z-10 text-center text-[10px] text-[#4F6B7A] dark:text-[#8EB7C2]">
        ElderCare OS • Role-Based Access Control
      </div>
    </div>
  );
}
