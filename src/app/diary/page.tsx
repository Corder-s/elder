"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { BookOpen, Plus, Clock, ArrowLeft, AlertCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { VoiceInputButton } from "@/components/ui/VoiceInputButton";

export default function DailyDiaryPage() {
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [shift, setShift] = useState("morning");
  const [entryType, setEntryType] = useState("shift_note");
  const [content, setContent] = useState("");
  const [voiceBanner, setVoiceBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadDiary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/diary");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load diary");
      setEntries(data.entries || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDiary();
  }, [loadDiary]);

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/diary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shift, entryType, content }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to save diary entry");
      return;
    }
    setIsAddModalOpen(false);
    setContent("");
    setVoiceBanner(null);
    await loadDiary();
  };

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
              <h1 className="text-lg font-black text-[#172B3A]">Daily Care Diary</h1>
              <p className="text-[11px] text-[#556B7A]">Shift logs, handovers &amp; voice-assisted notes</p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={() => setIsAddModalOpen(true)}
            className="bg-gradient-to-r from-[#123B4A] to-[#168C83] text-white text-xs h-9 rounded-xl font-bold px-3 shadow-soft flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>New Note</span>
          </Button>
        </div>

        {error && (
          <div className="p-3 rounded-2xl bg-[#FFE4E6] text-[#E11D48] text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] text-center text-xs text-[#556B7A]">
            Loading daily care diary...
          </div>
        ) : entries.length === 0 ? (
          <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] text-center text-xs text-[#556B7A]">
            No diary entries logged yet.
          </div>
        ) : (
          <div className="space-y-3">
            {entries.map((act) => (
              <div key={act.id} className="p-4 rounded-3xl bg-white border border-[#DCE4EA] shadow-card space-y-2.5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#E6F4F3] text-[#123B4A]">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-xs font-black text-[#172B3A] capitalize">
                        {(act.entry_type || "shift_note").replace(/_/g, " ")} ({act.shift})
                      </h3>
                      <p className="text-[11px] text-[#556B7A]">
                        Logged by {act.author_name || "Staff"}
                      </p>
                    </div>
                  </div>
                  <Badge variant="purple" className="text-[10px] uppercase font-bold">
                    {act.shift}
                  </Badge>
                </div>

                <p className="p-3 rounded-2xl bg-[#F5F7FA] border border-[#DCE4EA]/80 text-xs text-[#172B3A] leading-relaxed">
                  {act.content}
                </p>

                <div className="flex items-center gap-1 text-[10px] text-[#556B7A]">
                  <Clock className="h-3 w-3" />
                  <span>{new Date(act.created_at).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Add Daily Care Note">
          <form onSubmit={handleAddEntry} className="space-y-3 pt-2">
            <div className="grid grid-cols-2 gap-2">
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value)}
                className="h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3 text-xs font-semibold"
              >
                <option value="morning">Morning Shift</option>
                <option value="afternoon">Afternoon Shift</option>
                <option value="night">Night Shift</option>
              </select>
              <select
                value={entryType}
                onChange={(e) => setEntryType(e.target.value)}
                className="h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3 text-xs font-semibold"
              >
                <option value="shift_note">Shift Note</option>
                <option value="handover">Shift Handover</option>
                <option value="meal_activity">Meal / Activity</option>
                <option value="incident">Incident Report</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#172B3A]">Note Content (Editable)</label>
              <VoiceInputButton
                targetContext="diary"
                onTranscriptReady={(draft, notice) => {
                  setContent((prev) => (prev ? `${prev} ${draft}` : draft));
                  setVoiceBanner(notice);
                }}
              />
            </div>

            {voiceBanner && (
              <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-[10px] text-amber-900 font-semibold">
                {voiceBanner}
              </div>
            )}

            <textarea
              required
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Dictate in English/Hindi or type care observations..."
              className="w-full rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] p-3 text-xs"
            />

            <Button type="submit" className="w-full bg-[#123B4A] text-white font-bold h-11 rounded-2xl">
              Save Verified Note
            </Button>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
