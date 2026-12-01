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
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-[#CBEAEC] text-[#102B3B] shadow-2xs"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-black text-[#102B3B]">Intelligent Reports</h1>
              <p className="text-[11px] text-[#4F6B7A]">SQL-verified metrics + AI draft narratives</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLanguage((p) => (p === "en" ? "hi" : "en"))}
              className="px-2.5 py-1.5 rounded-xl bg-white border border-[#CBEAEC] text-[10px] font-bold text-[#008C95]"
            >
              {language === "hi" ? "हिंदी" : "EN"}
            </button>
            <Button
              size="sm"
              type="button"
              disabled={summarizing || loading}
              onClick={() => void loadReport(true, language)}
              className="h-8 rounded-xl bg-[#008C95] text-white text-[11px] font-bold px-2.5 flex items-center gap-1"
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
          <div className="p-4 rounded-3xl bg-[#DDF7F8]/60 border border-[#CBEAEC] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-[#006C78]">{aiNarrative.title}</span>
              <Badge variant="purple" className="text-[9px]">Draft Summary</Badge>
            </div>
            <p className="text-xs text-[#102B3B] leading-relaxed">{aiNarrative.summary}</p>
            {aiNarrative.isMachineTranslated && aiNarrative.originalEnglish && (
              <p className="text-[10px] text-[#4F6B7A]">
                {aiNarrative.translationDisclaimer} Original: {aiNarrative.originalEnglish}
              </p>
            )}
            <p className="text-[10px] text-[#4F6B7A]">{aiNarrative.reviewNotice}</p>
          </div>
        )}

        {loading ? (
          <div className="p-8 text-center text-xs text-[#4F6B7A]">Aggregating live organization metrics...</div>
        ) : !report ? null : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-3xl bg-white border border-[#CBEAEC] shadow-card">
                <span className="text-[10px] font-bold text-[#4F6B7A] uppercase">Active Residents</span>
                <p className="text-2xl font-black text-[#008C95] mt-1">{report.residents?.active ?? 0}</p>
                <span className="text-[11px] text-[#4F6B7A]">Total: {report.residents?.total ?? 0}</span>
              </div>
              <div className="p-4 rounded-3xl bg-white border border-[#CBEAEC] shadow-card">
                <span className="text-[10px] font-bold text-[#4F6B7A] uppercase">Bed Occupancy</span>
                <p className="text-2xl font-black text-[#102B3B] mt-1">
                  {report.facilities?.occupiedBeds ?? 0}/{report.facilities?.totalBeds ?? 0}
                </p>
                <span className="text-[11px] text-[#4F6B7A]">Available: {report.facilities?.availableBeds ?? 0}</span>
              </div>
              <div className="p-4 rounded-3xl bg-white border border-[#CBEAEC] shadow-card">
                <span className="text-[10px] font-bold text-[#4F6B7A] uppercase">Daily Operations</span>
                <p className="text-2xl font-black text-[#008C95] mt-1">{report.dailyOperations?.todayDiaryEntries ?? 0}</p>
                <span className="text-[11px] text-[#4F6B7A]">
                  Admissions today: {report.dailyOperations?.todayAdmissions ?? 0}
                </span>
              </div>
              <div className="p-4 rounded-3xl bg-white border border-[#CBEAEC] shadow-card">
                <span className="text-[10px] font-bold text-[#4F6B7A] uppercase">Tasks &amp; Overdue</span>
                <p className="text-2xl font-black text-[#EA580C] mt-1">{report.tasks?.pending ?? 0}</p>
                <span className="text-[11px] text-[#4F6B7A]">Overdue: {report.tasks?.overdue ?? 0}</span>
              </div>
              <div className="p-4 rounded-3xl bg-white border border-[#CBEAEC] shadow-card">
                <span className="text-[10px] font-bold text-[#4F6B7A] uppercase">Rescue Cases</span>
                <p className="text-2xl font-black text-[#EA580C] mt-1">{report.rescue?.open ?? 0}</p>
                <span className="text-[11px] text-[#4F6B7A]">Resolved: {report.rescue?.resolved ?? 0}</span>
              </div>
              <div className="p-4 rounded-3xl bg-white border border-[#CBEAEC] shadow-card">
                <span className="text-[10px] font-bold text-[#4F6B7A] uppercase">Monthly Activity</span>
                <p className="text-2xl font-black text-[#16A34A] mt-1">{report.monthlyActivities?.monthlyDiaryEntries ?? 0}</p>
                <span className="text-[11px] text-[#4F6B7A]">
                  Admissions: {report.monthlyActivities?.monthlyAdmissions ?? 0}
                </span>
              </div>
              {report.finance && (
                <div className="col-span-2 p-4 rounded-3xl bg-white border border-[#CBEAEC] shadow-card flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-[#4F6B7A] uppercase">Financial Summary</span>
                    <p className="text-sm font-black text-[#102B3B] mt-0.5">
                      Donations: ₹{report.finance.totalDonations.toLocaleString("en-IN")}
                    </p>
                    <p className="text-xs text-[#4F6B7A]">
                      Expenses: ₹{report.finance.totalExpenses.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <BarChart3 className="h-8 w-8 text-[#008C95]" />
                </div>
              )}
            </div>

            {report.sourceReferences && (
              <div className="p-3 rounded-2xl bg-white border border-[#CBEAEC] text-[10px] text-[#4F6B7A] space-y-1">
                <div className="flex items-center gap-1 font-bold text-[#102B3B]">
                  <BookOpen className="h-3.5 w-3.5 text-[#008C95]" />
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
