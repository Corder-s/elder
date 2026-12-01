"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Shield, Lock, Mail, ArrowRight, Loader2, AlertCircle } from "lucide-react";

export default function PlatformLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Login failed");
      }

      if (!data.user.isPlatformAdmin) {
        throw new Error("This account does not hold Platform Owner administrative privileges.");
      }

      if (data.mfaRequired || data.mfaSetupRequired) {
        router.push("/platform/mfa");
        return;
      }

      router.push("/platform/dashboard");
    } catch (err: any) {
      setError(err.message || "Failed to sign in to Platform Control Center");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#081A23] text-[#EBF9FA] flex flex-col justify-center items-center px-4">
      <div className="max-w-md w-full bg-[#0E2530] border border-[#173B4B] rounded-3xl p-8 shadow-2xl">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-teal-cta flex items-center justify-center text-white shadow-floating mb-4">
            <Shield className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">Platform Owner Portal</h1>
          <p className="text-xs text-[#10BDB9]/80 mt-1 uppercase tracking-widest font-semibold">
            System Control &amp; Multi-Tenant Telemetry
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-[#EF5350]/15 border border-[#EF5350]/40 text-[#FF8A80] text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#EF5350] flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#8EB7C2] mb-1.5">
              Platform Master Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#10BDB9] absolute left-3.5 top-3.5" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#123341] border border-[#173B4B] rounded-2xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#10BDB9]"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#8EB7C2] mb-1.5">
              Master Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#10BDB9] absolute left-3.5 top-3.5" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#123341] border border-[#173B4B] rounded-2xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#10BDB9]"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-6 py-3.5 rounded-full bg-teal-cta hover:brightness-105 font-bold text-sm text-white flex items-center justify-center gap-2 shadow-floating transition-all disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Authenticating...
              </>
            ) : (
              <>
                Enter Platform Console <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-teal-900/40 text-center">
          <p className="text-[11px] text-teal-300/50">
            Protected infrastructure. All administrative access events are audited and permanently logged.
          </p>
        </div>
      </div>
    </div>
  );
}
