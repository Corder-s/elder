"use client";

import React from "react";
import { Logo } from "./Logo";
import {
  BotanicalWavesBackdrop,
  ElderlyCoupleHeroIllustration,
} from "@/components/illustrations/HealthcareIllustrations";

export function SplashScreen({ statusText = "Securing your care workspace..." }: { statusText?: string }) {
  return (
    <div className="relative min-h-screen bg-[#F5FCFD] dark:bg-[#081A23] flex flex-col items-center justify-center p-6 overflow-hidden select-none">
      <BotanicalWavesBackdrop />
      <div className="relative z-10 flex flex-col items-center text-center max-w-sm space-y-5">
        <Logo size="xl" stacked showText showTagline animateEntrance />
        <ElderlyCoupleHeroIllustration className="w-48 h-40" />
        <div className="flex items-center gap-2 text-xs font-bold text-[#008C95] dark:text-[#10BDB9]">
          <span className="h-2 w-2 rounded-full bg-[#10BDB9] animate-ping" />
          <span>{statusText}</span>
        </div>
      </div>
    </div>
  );
}
