"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Sparkles, Send, ShieldAlert, RefreshCw, BookOpen } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-[#DCE4EA] text-[#172B3A]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-black text-[#172B3A]">Workspace AI Assistant</h1>
              <p className="text-[11px] text-[#556B7A]">Read-only, permission-scoped NGO insights</p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-white border border-[#DCE4EA] p-1">
            <button
              type="button"
              onClick={() => setLanguage("en")}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                language === "en" ? "bg-[#123B4A] text-white" : "text-[#556B7A]"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage("hi")}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                language === "hi" ? "bg-[#123B4A] text-white" : "text-[#556B7A]"
              }`}
            >
              हिंदी
            </button>
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-[#FFF7ED] border border-[#FED7AA] text-[#9A3412] text-[11px] flex items-start gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Strict AI Safety: Read-only access limited to your organization, branch, and role permissions.
            No clinical diagnosis, prescriptions, or unrestricted SQL execution permitted.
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
            className="flex-1 h-11 rounded-2xl border border-[#DCE4EA] bg-white px-4 text-xs text-[#172B3A]"
          />
          <Button
            type="submit"
            disabled={loading || !question.trim()}
            className="h-11 rounded-2xl bg-[#123B4A] text-white text-xs font-bold px-4"
          >
            {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => void ask(p)}
              className="px-2.5 py-1.5 rounded-xl bg-white border border-[#DCE4EA] text-[10px] font-semibold text-[#0E2E3A] hover:bg-[#F5F7FA]"
            >
              {p}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {history.length === 0 ? (
            <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] text-center space-y-2">
              <Sparkles className="h-6 w-6 text-[#123B4A] mx-auto" />
              <p className="text-xs font-bold text-[#172B3A]">Ask a verified question above</p>
              <p className="text-[11px] text-[#556B7A]">
                Every answer cites its live PostgreSQL data module and obeys role &amp; branch permissions.
              </p>
            </div>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                className={`p-4 rounded-3xl border shadow-card space-y-2 ${
                  item.safetyBlocked ? "bg-[#FFF1F2] border-[#FDA4AF]" : "bg-white border-[#DCE4EA]"
                }`}
              >
                <p className="text-[11px] font-bold text-[#556B7A]">Q: {item.question}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-[#172B3A]">{item.title}</span>
                  <Badge variant={item.safetyBlocked ? "danger" : "purple"} className="text-[9px]">
                    {item.safetyBlocked ? "Blocked" : "Verified SQL"}
                  </Badge>
                </div>
                <p className="text-xs text-[#172B3A] leading-relaxed">{item.summary}</p>
                {item.isMachineTranslated && item.originalEnglish && (
                  <div className="p-2 rounded-xl bg-[#F5F7FA] border border-[#DCE4EA] text-[10px] text-[#556B7A] space-y-0.5">
                    <p className="font-bold text-[#123B4A]">{item.translationDisclaimer}</p>
                    <p>Original English: {item.originalEnglish}</p>
                  </div>
                )}
                {item.warning && (
                  <p className="text-[10px] text-[#EA580C] font-semibold">{item.warning}</p>
                )}
                {item.sources && item.sources.length > 0 && (
                  <div className="pt-1 flex flex-wrap gap-1.5">
                    {item.sources.map((s, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F5F7FA] border border-[#DCE4EA] text-[10px] text-[#556B7A]"
                      >
                        <BookOpen className="h-3 w-3 text-[#123B4A]" />
                        {s.module} ({s.count})
                      </span>
                    ))}
                  </div>
                )}
                {item.error && (
                  <button
                    type="button"
                    onClick={() => void ask(item.question)}
                    className="text-[10px] font-bold text-[#123B4A] underline"
                  >
                    Retry question
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
