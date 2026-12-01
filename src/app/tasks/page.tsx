"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  ArrowLeft,
  CheckCircle2,
  BellRing,
  RefreshCw,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { VoiceInputButton } from "@/components/ui/VoiceInputButton";

export default function TasksPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [reminders, setReminders] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterPriority, setFilterPriority] = useState<string>("all");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState("medium");
  const [voiceBanner, setVoiceBanner] = useState<string | null>(null);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, rRes] = await Promise.all([fetch("/api/tasks"), fetch("/api/reminders")]);
      const tData = await tRes.json();
      const rData = await rRes.json();
      setTasks(tData.tasks || []);
      setReminders(rData.reminders || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const toggleTask = async (task: any) => {
    if (task.status === "completed") return;
    const res = await fetch("/api/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: task.id, status: "completed" }),
    });
    if (res.ok) await loadAll();
  };

  const syncSmartReminders = async () => {
    setSyncMsg(null);
    const res = await fetch("/api/reminders", { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      setSyncMsg(
        data.materializedCount > 0
          ? `Synced ${data.materializedCount} deterministic reminder(s) without duplicates.`
          : "All deterministic reminders are already up to date."
      );
      await loadAll();
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTaskTitle.trim(), priority: newTaskPriority }),
    });
    if (res.ok) {
      setNewTaskTitle("");
      setVoiceBanner(null);
      setIsAddModalOpen(false);
      await loadAll();
    }
  };

  const completedCount = tasks.filter((t) => t.status === "completed").length;
  const filtered = tasks.filter((t) => {
    const matchesSearch = (t.title || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterPriority === "all" || t.priority === filterPriority;
    return matchesSearch && matchesFilter;
  });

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
              <h1 className="text-lg font-black text-[#102B3B]">Tasks &amp; Smart Reminders</h1>
              <p className="text-[11px] text-[#4F6B7A]">Deterministic operational alerts &amp; duties</p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={() => setIsAddModalOpen(true)}
            className="bg-gradient-to-r from-[#008C95] to-[#10BDB9] text-white text-xs h-9 rounded-xl font-bold px-3 shadow-soft flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>Add Task</span>
          </Button>
        </div>

        {/* Deterministic Smart Reminders Banner */}
        <div className="p-4 rounded-3xl bg-white border border-[#CBEAEC] shadow-card space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <BellRing className="h-4 w-4 text-[#008C95]" />
              <span className="text-xs font-black text-[#102B3B]">Smart Operational Reminders</span>
            </div>
            <button
              type="button"
              onClick={syncSmartReminders}
              className="text-[10px] font-bold text-[#008C95] flex items-center gap-1"
            >
              <RefreshCw className="h-3 w-3" /> Sync Alerts
            </button>
          </div>
          {syncMsg && <p className="text-[10px] font-semibold text-[#16A34A]">{syncMsg}</p>}
          {reminders.length === 0 ? (
            <p className="text-[11px] text-[#4F6B7A]">No active operational reminders.</p>
          ) : (
            <div className="space-y-1.5">
              {reminders.map((rem, idx) => (
                <Link
                  key={idx}
                  href={rem.href}
                  className="p-2.5 rounded-2xl bg-[#F5FCFD] border border-[#CBEAEC] flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-[#102B3B]">{rem.title}</p>
                    <p className="text-[10px] text-[#4F6B7A]">{rem.detail}</p>
                  </div>
                  <Badge variant={rem.priority === "urgent" ? "danger" : "purple"} className="text-[9px] uppercase">
                    {rem.priority}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Progress Bar */}
        <div className="p-4 rounded-3xl bg-white border border-[#CBEAEC] shadow-card space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-[#102B3B]">Task Completion</span>
            <span className="text-xs font-bold text-[#008C95]">{completedCount} / {tasks.length} Done</span>
          </div>
          <div className="w-full bg-[#F5FCFD] h-2.5 rounded-full overflow-hidden border border-[#CBEAEC]">
            <div
              className="bg-gradient-to-r from-[#008C95] to-[#10BDB9] h-full rounded-full transition-all"
              style={{ width: tasks.length > 0 ? `${(completedCount / tasks.length) * 100}%` : "0%" }}
            />
          </div>
        </div>

        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search task or reminder..."
          icon={<Search className="h-4 w-4 text-[#4F6B7A]" />}
          className="h-11 rounded-2xl bg-white border-[#CBEAEC] text-xs"
        />

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {["all", "urgent", "high", "medium", "low"].map((p) => (
            <button
              key={p}
              onClick={() => setFilterPriority(p)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap ${
                filterPriority === p
                  ? "bg-[#008C95] text-white shadow-soft"
                  : "bg-white text-[#4F6B7A] border border-[#CBEAEC]"
              }`}
            >
              {p === "all" ? "All Priorities" : p}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="p-6 rounded-3xl bg-white border border-[#CBEAEC] text-center text-xs text-[#4F6B7A]">
            Loading tasks...
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((item) => {
              const isDone = item.status === "completed";
              const isUrgentOrHigh = item.priority === "urgent" || item.priority === "high";
              return (
                <div
                  key={item.id}
                  onClick={() => void toggleTask(item)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                    isDone ? "bg-[#F5FCFD]/60 border-[#CBEAEC] opacity-75" : "bg-white border-[#CBEAEC] shadow-card"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`h-5 w-5 rounded-lg border-2 flex items-center justify-center ${
                        isDone ? "bg-[#16A34A] border-[#16A34A] text-white" : "border-[#CBEAEC] bg-[#F5FCFD]"
                      }`}
                    >
                      {isDone && <CheckCircle2 className="h-3.5 w-3.5" />}
                    </div>
                    <div>
                      <h3 className={`text-xs font-bold ${isDone ? "line-through text-[#4F6B7A]" : "text-[#102B3B]"}`}>
                        {item.title}
                      </h3>
                      <p className="text-[10px] text-[#4F6B7A]">
                        {item.task_category || "general"} • {item.assigned_to_name || "Unassigned"}
                      </p>
                    </div>
                  </div>
                  <Badge variant={isUrgentOrHigh ? "danger" : item.priority === "medium" ? "warning" : "secondary"} className="text-[9px] uppercase font-bold">
                    {item.priority}
                  </Badge>
                </div>
              );
            })}
          </div>
        )}

        <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Add New Task / Reminder">
          <form onSubmit={handleAddTask} className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#102B3B]">Task Description</label>
              <VoiceInputButton
                targetContext="task"
                onTranscriptReady={(draft, notice) => {
                  setNewTaskTitle(draft);
                  setVoiceBanner(notice);
                }}
              />
            </div>
            {voiceBanner && (
              <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-[10px] text-amber-900 font-semibold">
                {voiceBanner}
              </div>
            )}
            <Input
              required
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="e.g. Schedule follow-up visit for resident"
              className="h-10 rounded-xl bg-[#F5FCFD] border-[#CBEAEC] text-xs"
            />
            <select
              value={newTaskPriority}
              onChange={(e) => setNewTaskPriority(e.target.value)}
              className="w-full h-10 rounded-xl border border-[#CBEAEC] bg-[#F5FCFD] px-3 text-xs font-semibold"
            >
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
              <option value="urgent">Urgent</option>
            </select>
            <Button type="submit" className="w-full bg-[#008C95] text-white font-bold h-11 rounded-2xl">
              Save Task
            </Button>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
