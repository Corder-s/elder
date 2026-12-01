"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, BookOpen, Send, ShieldAlert, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { AnimatedButton, AnimatedCard, AnimatedTabs } from "@/components/motion/MotionPrimitives";

interface AssistantAnswer {
  id: string;
  question: string;
  title: string;
  summary: string;
  originalEnglish?: string;
  isMachineTranslated?: boolean;
  translationDisclaimer?: string;
  safetyBlocked?: boolean;
  sources?: Array<{ module: string; query: string; count: number }>;
  warning?: string;
  error?: string;
}

const SUGGESTED_PROMPTS = [
  "How many residents are currently active?",
  "How many beds are available?",
  "Which tasks are pending?",
  "What appointments are scheduled?",
  "Summarize today's activities.",
  "Summarize this month's expenses.",
  "Find relevant authorized documents.",
];

export default function AiAssistantPage() {
  const [question, setQuestion] = useState("");
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<AssistantAnswer[]>([]);

  const ask = async (textToAsk?: string) => {
    const q = (textToAsk ?? question).trim();
    if (!q || loading) return;
    setLoading(true);
    if (!textToAsk) setQuestion("");

    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, language }),
      });
      const data = await res.json();
      if (!res.ok) {
        setHistory((prev) => [
          {
            id: `${Date.now()}`,
            question: q,
            title: res.status === 403 ? "Permission Denied" : "Query Blocked",
            summary: data.error || "Unable to complete request",
            safetyBlocked: true,
            error: data.error,
          },
          ...prev,
        ]);
      } else {
        setHistory((prev) => [
          {
            id: `${Date.now()}`,
            question: q,
            title: data.title,
            summary: data.summary,
            originalEnglish: data.originalEnglish,
            isMachineTranslated: data.isMachineTranslated,
            translationDisclaimer: data.translationDisclaimer,
            safetyBlocked: data.safetyBlocked,
            sources: data.sources || [],
            warning: data.warning,
          },
          ...prev,
        ]);
      }
    } catch {
      setHistory((prev) => [
        {
          id: `${Date.now()}`,
          question: q,
          title: "Offline / Connectivity Error",
          summary: "Unable to reach AI assistant backend. Check your connection and retry.",
          error: "Network error",
        },
        ...prev,
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] text-[#102B3B] dark:text-[#EBF9FA] shadow-card"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="flex items-center gap-2">
              <motion.div
                animate={{ scale: [1, 1.07, 1] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
                className="h-10 w-10 rounded-2xl bg-teal-cta text-white flex items-center justify-center shadow-soft"
              >
                <Sparkles className="h-5 w-5" />
              </motion.div>
              <div>
                <h1 className="text-lg font-black text-[#102B3B] dark:text-[#EBF9FA]">
                  ElderCare AI Assistant
                </h1>
                <p className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">
                  Permission-scoped, read-only workspace insights
                </p>
              </div>
            </div>
          </div>

          <AnimatedTabs
            layoutId="ai-lang-toggle"
            activeTab={language}
            onChange={setLanguage}
            tabs={[
              { id: "en", label: "English" },
              { id: "hi", label: "हिंदी" },
            ]}
            className="w-36"
          />
        </div>

        <div className="p-3.5 rounded-2xl bg-[#FFB52E]/15 border border-[#FFB52E]/40 text-[#9B6300] dark:text-[#FFD27D] text-[11px] flex items-start gap-2 font-semibold">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Clinical Safety Rule: Read-only access bounded to your organization, branch, and role permissions. AI cannot diagnose or prescribe medication.
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void ask();
          }}
          className="flex gap-2"
        >
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={
              language === "hi"
                ? "निवासी, बिस्तर, कार्य, खर्च या दस्तावेज़ के बारे में पूछें..."
                : "Ask about residents, beds, tasks, expenses, or documents..."
            }
            className="flex-1 h-12 rounded-2xl border border-[#CBEAEC] dark:border-[#173B4B] bg-white dark:bg-[#0E2530] px-4 text-xs font-medium text-[#102B3B] dark:text-[#EBF9FA] shadow-card focus:outline-none focus:ring-2 focus:ring-[#10BDB9]/40"
          />
          <AnimatedButton
            type="submit"
            variant="gradient"
            size="md"
            loading={loading}
            disabled={loading || !question.trim()}
            className="h-12 rounded-2xl px-5"
          >
            {!loading && <Send className="h-4 w-4" />}
          </AnimatedButton>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => void ask(p)}
              className="px-3 py-1.5 rounded-full bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] text-[11px] font-bold text-[#006C78] dark:text-[#10BDB9] hover:bg-[#DDF7F8] transition-colors shadow-card"
            >
              {p}
            </button>
          ))}
        </div>

        {loading && (
          <AnimatedCard className="p-4 flex items-center gap-3 text-xs font-bold text-[#008C95] dark:text-[#10BDB9]">
            <div className="flex gap-1">
              {[0, 1, 2].map((dot) => (
                <motion.span
                  key={dot}
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 0.6, repeat: Infinity, delay: dot * 0.12 }}
                  className="h-2 w-2 rounded-full bg-[#10BDB9]"
                />
              ))}
            </div>
            <span>Querying authorized workspace modules...</span>
          </AnimatedCard>
        )}

        <div className="space-y-3">
          {history.length === 0 ? (
            <AnimatedCard className="p-6 text-center space-y-2">
              <Sparkles className="h-7 w-7 text-[#008C95] dark:text-[#10BDB9] mx-auto" />
              <p className="text-xs font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
                Ask a verified operational question above
              </p>
              <p className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">
                Responses cite live PostgreSQL data sources and obey branch &amp; role boundaries.
              </p>
            </AnimatedCard>
          ) : (
            history.map((item, idx) => (
              <AnimatedCard
                key={item.id}
                index={idx}
                className={`p-4 space-y-2 ${
                  item.safetyBlocked ? "border-[#EF5350]/50 bg-[#EF5350]/10 dark:bg-[#EF5350]/15" : ""
                }`}
              >
                <p className="text-[11px] font-bold text-[#4F6B7A] dark:text-[#8EB7C2]">Q: {item.question}</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-[#102B3B] dark:text-[#EBF9FA]">{item.title}</span>
                  <Badge variant={item.safetyBlocked ? "danger" : "secondary"} className="text-[9px]">
                    {item.safetyBlocked ? "Blocked" : "Verified SQL"}
                  </Badge>
                </div>
                <p className="text-xs text-[#102B3B] dark:text-[#EBF9FA] leading-relaxed">{item.summary}</p>
                {item.isMachineTranslated && item.originalEnglish && (
                  <div className="p-2.5 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] border border-[#CBEAEC] dark:border-[#173B4B] text-[10px] text-[#4F6B7A] dark:text-[#8EB7C2] space-y-0.5">
                    <p className="font-bold text-[#008C95] dark:text-[#10BDB9]">{item.translationDisclaimer}</p>
                    <p>Original English: {item.originalEnglish}</p>
                  </div>
                )}
                {item.warning && (
                  <p className="text-[10px] text-[#FFB52E] font-bold">{item.warning}</p>
                )}
                {item.sources && item.sources.length > 0 && (
                  <div className="pt-1 flex flex-wrap gap-1.5">
                    {item.sources.map((s, sIdx) => (
                      <span
                        key={sIdx}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DDF7F8] dark:bg-[#123341] text-[10px] font-bold text-[#006C78] dark:text-[#10BDB9]"
                      >
                        <BookOpen className="h-3 w-3" />
                        {s.module} ({s.count})
                      </span>
                    ))}
                  </div>
                )}
                {item.error && (
                  <button
                    type="button"
                    onClick={() => void ask(item.question)}
                    className="text-[10px] font-extrabold text-[#008C95] dark:text-[#10BDB9] underline"
                  >
                    Retry question
                  </button>
                )}
              </AnimatedCard>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
