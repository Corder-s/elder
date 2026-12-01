"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle, Mic, MicOff } from "lucide-react";

interface VoiceInputButtonProps {
  language?: "en" | "hi";
  targetContext?: "diary" | "vitals_note" | "rescue" | "task";
  onTranscriptReady: (draftText: string, safetyNotice: string) => void;
  className?: string;
}

export function VoiceInputButton({
  language = "en",
  targetContext = "diary",
  onTranscriptReady,
  className = "",
}: VoiceInputButtonProps) {
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [voiceLang, setVoiceLang] = useState<"en" | "hi">(language);
  const [hint, setHint] = useState<string | null>(null);

  const sendToTranscribeCleaner = async (rawText: string) => {
    setProcessing(true);
    setHint(null);
    try {
      const res = await fetch("/api/ai/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: rawText, language: voiceLang, targetContext }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Voice cleanup failed");
      onTranscriptReady(data.editableDraft, data.safetyNotice);
    } catch {
      onTranscriptReady(
        rawText,
        "Voice transcript inserted as an unverified draft. Please review before saving."
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleToggleSpeech = () => {
    setHint(null);
    const w = window as any;
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setHint("Voice microphone API unavailable on this browser/device; type draft manually.");
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = voiceLang === "hi" ? "hi-IN" : "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setListening(true);
    recognition.onresult = (event: any) => {
      const spoken = event?.results?.[0]?.[0]?.transcript || "";
      setListening(false);
      if (spoken.trim()) {
        void sendToTranscribeCleaner(spoken.trim());
      }
    };
    recognition.onerror = () => {
      setListening(false);
      setHint("Microphone permission denied or speech not recognized.");
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  return (
    <div className={`inline-flex flex-col gap-1 ${className}`}>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setVoiceLang((prev) => (prev === "en" ? "hi" : "en"))}
          className="px-2.5 py-1 rounded-xl border border-[#CBEAEC] dark:border-[#173B4B] bg-[#F5FCFD] dark:bg-[#123341] text-[10px] font-extrabold text-[#006C78] dark:text-[#10BDB9]"
          title="Switch voice input language (English / Hindi)"
        >
          {voiceLang === "hi" ? "हिंदी" : "EN"}
        </button>
        <button
          type="button"
          disabled={processing}
          onClick={handleToggleSpeech}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border text-[11px] font-bold transition-colors ${
            listening
              ? "bg-[#EF5350]/15 border-[#EF5350]/40 text-[#EF5350]"
              : "bg-[#DDF7F8] border-[#CBEAEC] text-[#006C78] dark:bg-[#123341] dark:border-[#173B4B] dark:text-[#10BDB9]"
          }`}
        >
          {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          <span>{listening ? "Listening..." : processing ? "Cleaning..." : "Voice Note"}</span>
          {listening && (
            <span className="flex items-center gap-0.5 h-3">
              {[0, 1, 2].map((b) => (
                <motion.span
                  key={b}
                  animate={{ scaleY: [0.4, 1, 0.4] }}
                  transition={{ duration: 0.45, repeat: Infinity, delay: b * 0.1 }}
                  className="w-0.5 h-3 rounded-full bg-[#EF5350]"
                />
              ))}
            </span>
          )}
        </button>
      </div>
      {hint && (
        <span className="text-[10px] text-[#4F6B7A] dark:text-[#8EB7C2] flex items-center gap-1">
          <AlertCircle className="h-3 w-3 text-[#FFB52E]" />
          {hint}
        </span>
      )}
    </div>
  );
}
