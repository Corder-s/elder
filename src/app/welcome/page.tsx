"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck, HeartHandshake, Building2 } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";

export default function WelcomePage() {
  return (
    <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1820] flex flex-col justify-between items-center p-4 sm:p-6 select-none">
      <div className="w-full max-w-md bg-white dark:bg-[#12232D] rounded-3xl border border-[#DCE4EA] dark:border-[#1F3946] shadow-soft overflow-hidden my-auto">
        <div className="pt-6 pb-4 px-6 flex flex-col items-center text-center bg-[#E6F4F3]/50 dark:bg-[#17303C]/60 border-b border-[#DCE4EA] dark:border-[#1F3946]">
          <Logo size="md" showText={true} />
          <div className="mt-4 w-full rounded-2xl bg-[#123B4A] text-white p-5 text-left space-y-2">
            <div className="flex items-center gap-2 text-[#89C9C3] text-[11px] font-bold uppercase tracking-wider">
              <HeartHandshake className="h-4 w-4" />
              <span>Multi-Tenant Healthcare SaaS</span>
            </div>
            <h1 className="text-xl font-black leading-snug">
              Complete Care Operations for Old Age Homes &amp; NGOs
            </h1>
            <p className="text-xs text-white/80 leading-relaxed">
              Manage resident admissions, clinical care, medication schedules, facilities, documents, and compliance in isolated NGO workspaces.
            </p>
          </div>
        </div>

        <div className="p-6 space-y-3">
          <Link href="/login" className="block w-full">
            <Button className="w-full h-12 rounded-2xl font-bold text-sm flex items-center justify-center gap-2">
              <span>Sign In to Workspace</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>

          <Link href="/ngo-application" className="block w-full">
            <Button variant="secondary" className="w-full h-11 rounded-2xl font-bold text-xs flex items-center justify-center gap-2">
              <Building2 className="h-4 w-4" />
              <span>Register Your NGO</span>
            </Button>
          </Link>

          <div className="grid grid-cols-2 gap-2">
            <Link href="/accept-invitation" className="block w-full">
              <Button variant="outline" className="w-full h-10 rounded-xl text-[11px] font-bold">
                Join Existing NGO
              </Button>
            </Link>
            <Link href="/application-status" className="block w-full">
              <Button variant="outline" className="w-full h-10 rounded-xl text-[11px] font-bold">
                Application Status
              </Button>
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-[11px] font-semibold text-[#516472] dark:text-[#9BB4C2]">
            <Link href="/register" className="hover:text-[#168C83] underline">
              Create Representative Account
            </Link>
            <span>•</span>
            <Link href="/platform/login" className="hover:text-[#168C83] inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" /> Platform Owner
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
