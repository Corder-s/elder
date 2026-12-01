"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { BarChart3, ArrowLeft, AlertCircle, RefreshCw, Sparkles, BookOpen } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function ReportsPage() {
  const [report, setReport] = useState<any>(null);
  const [aiNarrative, setAiNarrative] = useState<any>(null);
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [loading, setLoading] = useState(true);
  const [summarizing, setSummarizing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async (withAi = false, lang: "en" | "hi" = language) => {
    if (withAi) setSummarizing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/reports?includeAiSummary=${withAi ? "true" : "false"}&language=${lang}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load analytics");
      setReport(data.report);
      if (data.aiNarrative) setAiNarrative(data.aiNarrative);
    } catch (err: any) {
      setError(err.message);
      if (!withAi) setReport(null);
    } finally {
      setLoading(false);
      setSummarizing(false);
    }
  }, [language]);

  useEffect(() => {
    void loadReport(false);
  }, [loadReport]);

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-[#DCE4EA] text-[#172B3A] shadow-2xs"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-black text-[#172B3A]">Intelligent Reports</h1>
              <p className="text-[11px] text-[#556B7A]">SQL-verified metrics + AI draft narratives</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLanguage((p) => (p === "en" ? "hi" : "en"))}
              className="px-2.5 py-1.5 rounded-xl bg-white border border-[#DCE4EA] text-[10px] font-bold text-[#123B4A]"
            >
              {language === "hi" ? "हिंदी" : "EN"}
            </button>
            <Button
              size="sm"
              type="button"
              disabled={summarizing || loading}
              onClick={() => void loadReport(true, language)}
              className="h-8 rounded-xl bg-[#123B4A] text-white text-[11px] font-bold px-2.5 flex items-center gap-1"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{summarizing ? "Summarizing..." : "AI Summary"}</span>
            </Button>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-[#FFE4E6] border border-[#FDA4AF] text-[#E11D48] text-xs flex items-center justify-between">
            <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4" />{error}</span>
            <button onClick={() => void loadReport(false)} className="font-bold underline flex items-center gap-1"><RefreshCw className="h-3 w-3" />Retry</button>
          </div>
        )}

        {aiNarrative && (
          <div className="p-4 rounded-3xl bg-[#E6F4F3]/60 border border-[#DDD6FE] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-[#0E2E3A]">{aiNarrative.title}</span>
              <Badge variant="purple" className="text-[9px]">Draft Summary</Badge>
            </div>
            <p className="text-xs text-[#172B3A] leading-relaxed">{aiNarrative.summary}</p>
            {aiNarrative.isMachineTranslated && aiNarrative.originalEnglish && (
              <p className="text-[10px] text-[#556B7A]">
                {aiNarrative.translationDisclaimer} Original: {aiNarrative.originalEnglish}
              </p>
            )}
            <p className="text-[10px] text-[#556B7A]">{aiNarrative.reviewNotice}</p>
          </div>
        )}

        {loading ? (
          <div className="p-8 text-center text-xs text-[#556B7A]">Aggregating live organization metrics...</div>
        ) : !report ? null : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-3xl bg-white border border-[#DCE4EA] shadow-card">
                <span className="text-[10px] font-bold text-[#556B7A] uppercase">Active Residents</span>
                <p className="text-2xl font-black text-[#123B4A] mt-1">{report.residents?.active ?? 0}</p>
                <span className="text-[11px] text-[#556B7A]">Total: {report.residents?.total ?? 0}</span>
              </div>
              <div className="p-4 rounded-3xl bg-white border border-[#DCE4EA] shadow-card">
                <span className="text-[10px] font-bold text-[#556B7A] uppercase">Bed Occupancy</span>
                <p className="text-2xl font-black text-[#172B3A] mt-1">
                  {report.facilities?.occupiedBeds ?? 0}/{report.facilities?.totalBeds ?? 0}
                </p>
                <span className="text-[11px] text-[#556B7A]">Available: {report.facilities?.availableBeds ?? 0}</span>
              </div>
              <div className="p-4 rounded-3xl bg-white border border-[#DCE4EA] shadow-card">
                <span className="text-[10px] font-bold text-[#556B7A] uppercase">Daily Operations</span>
                <p className="text-2xl font-black text-[#123B4A] mt-1">{report.dailyOperations?.todayDiaryEntries ?? 0}</p>
                <span className="text-[11px] text-[#556B7A]">
                  Admissions today: {report.dailyOperations?.todayAdmissions ?? 0}
                </span>
              </div>
              <div className="p-4 rounded-3xl bg-white border border-[#DCE4EA] shadow-card">
                <span className="text-[10px] font-bold text-[#556B7A] uppercase">Tasks &amp; Overdue</span>
                <p className="text-2xl font-black text-[#EA580C] mt-1">{report.tasks?.pending ?? 0}</p>
                <span className="text-[11px] text-[#556B7A]">Overdue: {report.tasks?.overdue ?? 0}</span>
              </div>
              <div className="p-4 rounded-3xl bg-white border border-[#DCE4EA] shadow-card">
                <span className="text-[10px] font-bold text-[#556B7A] uppercase">Rescue Cases</span>
                <p className="text-2xl font-black text-[#EA580C] mt-1">{report.rescue?.open ?? 0}</p>
                <span className="text-[11px] text-[#556B7A]">Resolved: {report.rescue?.resolved ?? 0}</span>
              </div>
              <div className="p-4 rounded-3xl bg-white border border-[#DCE4EA] shadow-card">
                <span className="text-[10px] font-bold text-[#556B7A] uppercase">Monthly Activity</span>
                <p className="text-2xl font-black text-[#16A34A] mt-1">{report.monthlyActivities?.monthlyDiaryEntries ?? 0}</p>
                <span className="text-[11px] text-[#556B7A]">
                  Admissions: {report.monthlyActivities?.monthlyAdmissions ?? 0}
                </span>
              </div>
              {report.finance && (
                <div className="col-span-2 p-4 rounded-3xl bg-white border border-[#DCE4EA] shadow-card flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-[#556B7A] uppercase">Financial Summary</span>
                    <p className="text-sm font-black text-[#172B3A] mt-0.5">
                      Donations: ₹{report.finance.totalDonations.toLocaleString("en-IN")}
                    </p>
                    <p className="text-xs text-[#556B7A]">
                      Expenses: ₹{report.finance.totalExpenses.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <BarChart3 className="h-8 w-8 text-[#123B4A]" />
                </div>
              )}
            </div>

            {report.sourceReferences && (
              <div className="p-3 rounded-2xl bg-white border border-[#DCE4EA] text-[10px] text-[#556B7A] space-y-1">
                <div className="flex items-center gap-1 font-bold text-[#172B3A]">
                  <BookOpen className="h-3.5 w-3.5 text-[#123B4A]" />
                  <span>Verified Sources ({new Date(report.generatedAt).toLocaleString()})</span>
                </div>
                <p>{report.sourceReferences.join(" • ")}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
