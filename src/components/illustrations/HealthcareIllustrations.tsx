"use client";

import React from "react";
import { motion } from "framer-motion";
import { Check, Heart, Lock, LogOut, Plus, ShieldCheck, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Curved cyan & mint-green botanical wave backdrop matching the reference design.
 * GPU-only transforms pause automatically when .app-backgrounded or .reduced-motion is applied.
 */
export function BotanicalWavesBackdrop({ className }: { className?: string }) {
  return (
    <div
      className={cn("pointer-events-none fixed inset-0 overflow-hidden select-none z-0", className)}
      aria-hidden="true"
    >
      {/* Soft top-left & top-right ambient radial glow */}
      <div className="absolute -top-28 -left-24 h-72 w-72 rounded-full bg-[#10BDB9]/14 dark:bg-[#10BDB9]/10 blur-3xl" />
      <div className="absolute top-12 -right-24 h-72 w-72 rounded-full bg-[#4DBD75]/14 dark:bg-[#4DBD75]/10 blur-3xl" />

      {/* Gentle top-left botanical leaf cluster */}
      <svg
        viewBox="0 0 180 180"
        className="absolute -top-6 -left-6 w-36 h-36 opacity-55 dark:opacity-25 animate-leaf-sway"
        fill="none"
      >
        <path d="M18 140C16 88 44 42 98 18C90 70 64 114 18 140Z" fill="#B5ECC8" />
        <path d="M46 154C64 108 100 76 152 66C130 112 94 142 46 154Z" fill="#9AE4DF" />
      </svg>

      {/* Bottom curved turquoise + mint-green overlapping waves */}
      <div className="absolute inset-x-0 bottom-0 h-44 sm:h-52 overflow-hidden">
        <svg
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-[-4%] w-[108%] h-full animate-wave-drift opacity-75 dark:opacity-25"
        >
          <path
            fill="#C7F1E5"
            d="M0,192L80,176C160,160,320,128,480,138.7C640,149,800,203,960,213.3C1120,224,1280,192,1360,176L1440,160L1440,320L0,320Z"
          />
          <path
            fill="#A9EAE6"
            fillOpacity="0.65"
            d="M0,256L90,234.7C180,213,360,171,540,176C720,181,900,235,1080,245.3C1260,256,1350,224,1440,208L1440,320L0,320Z"
          />
        </svg>
      </div>
    </div>
  );
}

/**
 * Friendly smiling elderly couple vector artwork for Welcome & Splash screens.
 */
export function ElderlyCoupleHeroIllustration({ className }: { className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={cn("relative mx-auto w-56 h-48 sm:w-64 sm:h-52 select-none", className)}
    >
      {/* Floating ambient container */}
      <div className="w-full h-full animate-float-gentle relative flex items-center justify-center">
        <div className="absolute inset-3 rounded-full bg-gradient-to-b from-[#DDF7F8] to-[#CBEAEC]/50 dark:from-[#123341] dark:to-[#0E2530]" />
        <svg viewBox="0 0 260 220" className="relative z-10 w-full h-full" fill="none">
          {/* Botanical side leaves */}
          <path d="M24 146C22 114 38 92 64 84C58 112 46 134 24 146Z" fill="#9AE4B4" />
          <path d="M236 146C238 114 222 92 196 84C202 112 214 134 236 146Z" fill="#89DFE3" />

          {/* Gentleman (Left) */}
          <path
            d="M52 204C52 162 76 142 104 142C126 142 142 154 148 176L148 204H52Z"
            fill="#008C95"
          />
          <path d="M92 142L104 166L116 142Z" fill="#FFFFFF" />
          {/* Neck & Head */}
          <rect x="95" y="122" width="18" height="24" rx="8" fill="#F8CBB0" />
          <ellipse cx="104" cy="96" rx="28" ry="31" fill="#FAD4BD" />
          {/* Silver Hair */}
          <path
            d="M76 92C75 70 90 58 106 58C124 58 134 72 132 90C125 76 112 72 98 73C86 74 79 82 76 92Z"
            fill="#E2EBEF"
          />
          {/* Glasses */}
          <circle cx="94" cy="96" r="7.5" stroke="#102B3B" strokeWidth="2.2" fill="#FFFFFF" fillOpacity="0.35" />
          <circle cx="115" cy="96" r="7.5" stroke="#102B3B" strokeWidth="2.2" fill="#FFFFFF" fillOpacity="0.35" />
          <path d="M101.5 96H107.5" stroke="#102B3B" strokeWidth="2.2" />
          {/* Friendly Smile & Mustache */}
          <path d="M96 108C101 105 109 105 113 108" stroke="#D2DCE2" strokeWidth="4" strokeLinecap="round" />
          <path d="M98 113C102 117 108 117 112 113" stroke="#102B3B" strokeWidth="2" strokeLinecap="round" />

          {/* Gentlewoman (Right) */}
          <path
            d="M122 204C126 164 146 146 172 146C198 146 218 164 218 204H122Z"
            fill="#4DBD75"
          />
          <path d="M161 146C166 160 178 160 183 146Z" fill="#DDF7F8" />
          {/* Neck & Head */}
          <rect x="163" y="126" width="16" height="22" rx="8" fill="#F8CBB0" />
          <circle cx="171" cy="70" r="14" fill="#DCE6EB" />
          <ellipse cx="171" cy="100" rx="25" ry="28" fill="#FAD4BD" />
          {/* Silver Hair Waves */}
          <path
            d="M146 96C146 76 158 67 172 67C186 67 196 78 196 96C190 84 180 80 171 80C160 80 152 85 146 96Z"
            fill="#E2EBEF"
          />
          {/* Eyes & Smile */}
          <circle cx="162" cy="100" r="2.2" fill="#102B3B" />
          <circle cx="180" cy="100" r="2.2" fill="#102B3B" />
          <path d="M164 111C168 116 175 116 179 111" stroke="#102B3B" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
        {/* Floating subtle heart badge */}
        <motion.div
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-3 right-5 h-8 w-8 rounded-full bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] shadow-card flex items-center justify-center text-[#EF5350]"
        >
          <Heart className="h-4 w-4 fill-[#EF5350]" />
        </motion.div>
      </div>
    </motion.div>
  );
}

/**
 * Elderly gentleman with smartphone & floating heart bubble matching Login screen.
 */
export function SeniorSmartphoneLoginIllustration({ className }: { className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={cn("relative mx-auto w-44 h-36 select-none", className)}
    >
      <div className="w-full h-full animate-float-gentle relative flex items-center justify-center">
        <div className="absolute inset-2 rounded-full bg-[#DDF7F8]/80 dark:bg-[#123341]" />
        <svg viewBox="0 0 200 160" className="relative z-10 w-full h-full" fill="none">
          {/* Torso */}
          <path d="M46 154C48 118 70 104 96 104C120 104 138 116 142 154H46Z" fill="#008C95" />
          <rect x="87" y="88" width="16" height="18" rx="7" fill="#F8CBB0" />
          <ellipse cx="95" cy="66" rx="23" ry="26" fill="#FAD4BD" />
          <path d="M72 62C72 44 85 35 97 35C110 35 120 45 118 61C112 50 102 48 92 48C82 48 76 53 72 62Z" fill="#E4ECEF" />
          <circle cx="87" cy="66" r="6" stroke="#102B3B" strokeWidth="2" />
          <circle cx="104" cy="66" r="6" stroke="#102B3B" strokeWidth="2" />
          <path d="M93 66H98" stroke="#102B3B" strokeWidth="2" />
          <path d="M89 79C93 83 99 83 103 79" stroke="#102B3B" strokeWidth="2" strokeLinecap="round" />
          {/* Smartphone in hand */}
          <rect x="118" y="88" width="28" height="46" rx="6" fill="#102B3B" />
          <rect x="121" y="92" width="22" height="36" rx="3" fill="#DDF7F8" />
          <circle cx="132" cy="108" r="5" fill="#10BDB9" />
        </svg>
        <div className="absolute top-3 right-3 h-8 w-8 rounded-full bg-white dark:bg-[#0E2530] border border-[#CBEAEC] shadow-card flex items-center justify-center text-[#EF5350]">
          <Heart className="h-4 w-4 fill-[#EF5350]" />
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Smiling elderly woman holding phone + '+' badge matching Create Account screen.
 */
export function SeniorWomanSignupIllustration({ className }: { className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={cn("relative mx-auto w-44 h-36 select-none", className)}
    >
      <div className="w-full h-full animate-float-gentle relative flex items-center justify-center">
        <div className="absolute inset-2 rounded-full bg-[#DDF7F8]/80 dark:bg-[#123341]" />
        <svg viewBox="0 0 200 160" className="relative z-10 w-full h-full" fill="none">
          <path d="M44 154C48 118 68 104 94 104C118 104 138 118 142 154H44Z" fill="#4DBD75" />
          <circle cx="94" cy="40" r="11" fill="#DCE6EB" />
          <rect x="86" y="88" width="16" height="18" rx="7" fill="#F8CBB0" />
          <ellipse cx="94" cy="66" rx="22" ry="25" fill="#FAD4BD" />
          <path d="M72 62C72 45 83 38 95 38C107 38 116 46 116 62C110 51 101 49 93 49C84 49 77 54 72 62Z" fill="#E4ECEF" />
          <circle cx="86" cy="66" r="2" fill="#102B3B" />
          <circle cx="102" cy="66" r="2" fill="#102B3B" />
          <path d="M88 78C92 82 98 82 102 78" stroke="#102B3B" strokeWidth="2" strokeLinecap="round" />
          <rect x="116" y="92" width="26" height="42" rx="6" fill="#102B3B" />
          <rect x="119" y="96" width="20" height="32" rx="3" fill="#FFFFFF" />
        </svg>
        <div className="absolute top-3 right-3 h-8 w-8 rounded-full bg-[#4DBD75] text-white shadow-soft flex items-center justify-center">
          <Plus className="h-4 w-4 stroke-[3]" />
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Elderly gentleman + teal padlock thought bubble matching Forgot Password screen.
 */
export function ForgotPasswordThoughtIllustration({ className }: { className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={cn("relative mx-auto w-48 h-36 select-none", className)}
    >
      <div className="w-full h-full animate-float-gentle relative flex items-center justify-center">
        <div className="absolute inset-2 rounded-full bg-[#DDF7F8]/80 dark:bg-[#123341]" />
        <svg viewBox="0 0 210 160" className="relative z-10 w-full h-full" fill="none">
          <path d="M40 154C44 118 62 104 88 104C112 104 128 118 132 154H40Z" fill="#008C95" />
          <rect x="78" y="88" width="16" height="18" rx="7" fill="#F8CBB0" />
          <ellipse cx="86" cy="66" rx="22" ry="25" fill="#FAD4BD" />
          <path d="M64 62C65 44 77 36 89 36C101 36 110 45 108 61C102 51 94 49 85 49C76 49 69 54 64 62Z" fill="#E4ECEF" />
          <circle cx="78" cy="66" r="5.5" stroke="#102B3B" strokeWidth="2" />
          <circle cx="94" cy="66" r="5.5" stroke="#102B3B" strokeWidth="2" />
          <path d="M84 66H88" stroke="#102B3B" strokeWidth="2" />
          {/* Thought dots */}
          <circle cx="118" cy="58" r="3" fill="#CBEAEC" />
          <circle cx="128" cy="50" r="4.5" fill="#CBEAEC" />
        </svg>
        {/* Padlock Thought Bubble */}
        <div className="absolute top-2 right-2 h-14 w-14 rounded-2xl bg-white dark:bg-[#0E2530] border-2 border-[#10BDB9] shadow-soft flex items-center justify-center text-[#008C95] dark:text-[#10BDB9]">
          <Lock className="h-6 w-6" />
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Glowing turquoise-teal security shield + checkmark + sparkles matching Reset Password screen.
 */
export function ResetSecurityShieldIllustration({ className }: { className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.86 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn("relative mx-auto w-28 h-28 flex items-center justify-center select-none", className)}
    >
      <div className="absolute inset-0 rounded-full bg-[#10BDB9]/20 blur-xl" />
      <div className="relative h-20 w-20 rounded-3xl bg-teal-cta shadow-floating flex items-center justify-center text-white">
        <ShieldCheck className="h-10 w-10" />
        <div className="absolute -bottom-1.5 -right-1.5 h-7 w-7 rounded-full bg-[#4DBD75] border-2 border-white flex items-center justify-center">
          <Check className="h-3.5 w-3.5 stroke-[3]" />
        </div>
      </div>
      <Sparkles className="absolute top-1 left-2 h-4 w-4 text-[#FFB52E] animate-pulse" />
      <Sparkles className="absolute bottom-2 right-1 h-4 w-4 text-[#10BDB9] animate-pulse" />
    </motion.div>
  );
}

/**
 * Warm amber-orange exit door icon badge matching Screen 6 Logout dialog.
 */
export function LogoutDoorBadge() {
  return (
    <motion.div
      initial={{ scale: 0.75, rotate: -8 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 360, damping: 24 }}
      className="mx-auto relative flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFF3DF] dark:bg-[#2B2214] border border-[#FFB52E]/40 text-[#FF8A2B] shadow-soft"
    >
      <LogOut className="h-8 w-8 stroke-[2.3]" />
    </motion.div>
  );
}

/**
 * Warm NGO workspace & care teamwork vector artwork for NGO onboarding & Setup Wizard.
 */
export function NgoCareWorkspaceIllustration({ className }: { className?: string }) {
  return (
    <div className={cn("relative mx-auto w-40 h-28 flex items-center justify-center select-none", className)}>
      <div className="absolute inset-2 rounded-3xl bg-[#DDF7F8] dark:bg-[#123341]" />
      <svg viewBox="0 0 180 120" className="relative z-10 w-full h-full" fill="none">
        <rect x="38" y="34" width="104" height="66" rx="14" fill="#FFFFFF" stroke="#CBEAEC" strokeWidth="2" />
        <path d="M30 42L90 12L150 42" stroke="#008C95" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="78" y="64" width="24" height="36" rx="4" fill="#10BDB9" />
        <circle cx="90" cy="46" r="9" fill="#4DBD75" />
        <path d="M90 42V50M86 46H94" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    </div>
  );
}
