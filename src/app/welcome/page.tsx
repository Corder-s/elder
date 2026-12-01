"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Building2, HeartPulse, ShieldCheck, Users } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import {
  BotanicalWavesBackdrop,
  ElderlyCoupleHeroIllustration,
} from "@/components/illustrations/HealthcareIllustrations";
import { AnimatedButton } from "@/components/motion/MotionPrimitives";
import { MOTION_EASING } from "@/lib/motion";

const HIGHLIGHTS = [
  {
    id: "health",
    label: "Health",
    title: "Health & Clinical Care",
    desc: "Manage vitals, consultations, prescriptions, and medication schedules safely.",
    icon: HeartPulse,
    color: "text-[#EF5350] bg-[#EF5350]/12",
  },
  {
    id: "safety",
    label: "Safety",
    title: "Tenant & Role Safety",
    desc: "Isolated NGO workspaces, encrypted vaults, and human-approved AI workflows.",
    icon: ShieldCheck,
    color: "text-[#4DBD75] bg-[#4DBD75]/15",
  },
  {
    id: "support",
    label: "Support",
    title: "Care & Family Support",
    desc: "Coordinate nurses, caretakers, rescue intake, and transparent family updates.",
    icon: Users,
    color: "text-[#008C95] bg-[#DDF7F8] dark:bg-[#123341] dark:text-[#10BDB9]",
  },
];

export default function WelcomePage() {
  const [activeSlide, setActiveSlide] = useState(0);

  return (
    <div className="relative min-h-screen bg-[#F5FCFD] dark:bg-[#081A23] flex flex-col items-center justify-between px-5 py-6 sm:py-8 overflow-x-hidden select-none">
      <BotanicalWavesBackdrop />

      <div className="relative z-10 w-full max-w-md my-auto flex flex-col items-center text-center space-y-5">
        {/* Stacked Reference Branding */}
        <Logo size="lg" stacked showText showTagline animateEntrance />

        {/* Friendly Elderly Couple Illustration */}
        <ElderlyCoupleHeroIllustration />

        {/* Headline & Subtitle */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.12, ease: MOTION_EASING.smooth }}
          className="space-y-2 px-2"
        >
          <h1 className="text-2xl sm:text-[26px] font-black tracking-tight text-[#102B3B] dark:text-[#EBF9FA] leading-tight">
            A Caring Digital Platform for Elderly Care
          </h1>
          <p className="text-xs sm:text-sm text-[#4F6B7A] dark:text-[#8EB7C2] leading-relaxed max-w-xs mx-auto">
            {HIGHLIGHTS[activeSlide].desc}
          </p>
        </motion.div>

        {/* Reference 3 Feature Cards: Health / Safety / Support */}
        <div className="grid grid-cols-3 gap-2.5 w-full">
          {HIGHLIGHTS.map((item, idx) => {
            const Icon = item.icon;
            const isSelected = activeSlide === idx;
            return (
              <motion.button
                key={item.id}
                type="button"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.16 + idx * 0.07, duration: 0.35 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setActiveSlide(idx)}
                className={`p-3 rounded-2xl bg-white dark:bg-[#0E2530] border transition-all flex flex-col items-center gap-2 shadow-card ${isSelected
                  ? "border-[#008C95] ring-2 ring-[#10BDB9]/25 dark:border-[#10BDB9]"
                  : "border-[#CBEAEC] dark:border-[#173B4B] hover:border-[#10BDB9]"
                  }`}
              >
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${item.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
                  {item.label}
                </span>
              </motion.button>
            );
          })}
        </div>

        {/* Dot Onboarding Indicators */}
        <div className="flex items-center justify-center gap-2" aria-label="Onboarding highlights">
          {HIGHLIGHTS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSlide(idx)}
              aria-label={`Show ${item.label} feature`}
              className={`h-2 rounded-full transition-all duration-200 ${activeSlide === idx
                ? "w-6 bg-[#008C95] dark:bg-[#10BDB9]"
                : "w-2 bg-[#CBEAEC] dark:bg-[#173B4B]"
                }`}
            />
          ))}
        </div>

        {/* Primary Teal Gradient CTA + App-First NGO Onboarding Links */}
        <div className="w-full space-y-2.5 pt-1">
          <Link href="/login" className="block w-full">
            <AnimatedButton variant="gradient" size="lg" className="w-full text-sm">
              <span>Get Started</span>
              <ArrowRight className="h-4 w-4" />
            </AnimatedButton>
          </Link>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <Link href="/ngo-application" className="block">
              <AnimatedButton variant="secondary" size="sm" className="w-full rounded-2xl">
                <Building2 className="h-3.5 w-3.5" />
                <span>Register NGO</span>
              </AnimatedButton>
            </Link>
            <Link href="/accept-invitation" className="block">
              <AnimatedButton variant="outline" size="sm" className="w-full rounded-2xl">
                <span>Join Existing NGO</span>
              </AnimatedButton>
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-[11px] font-bold text-[#4F6B7A] dark:text-[#8EB7C2]">
            <Link href="/application-status" className="hover:text-[#008C95] dark:hover:text-[#10BDB9] underline">
              Application Status
            </Link>
            <span>•</span>
            <Link href="/register" className="hover:text-[#008C95] dark:hover:text-[#10BDB9] underline">
              Create Account
            </Link>
            <span>•</span>
            <Link href="/platform/login" className="hover:text-[#008C95] dark:hover:text-[#10BDB9]">
              Platform Console
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
