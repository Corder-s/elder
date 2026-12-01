"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Search, X, Users, Ambulance, ArrowRight, FileText, CheckSquare, UserCheck } from "lucide-react";

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function GlobalSearchModal({ isOpen, onClose }: GlobalSearchModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any>({
    residents: [],
    admissions: [],
    documents: [],
    tasks: [],
    visitors: [],
    rescues: [],
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !query.trim()) {
      setResults({ residents: [], admissions: [], documents: [], tasks: [], visitors: [], rescues: [] });
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const d = await res.json();
          setResults(d.results || {});
        }
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [isOpen, query]);

  if (!isOpen) return null;

  const {
    residents = [],
    admissions = [],
    documents = [],
    tasks = [],
    visitors = [],
    rescues = [],
  } = results;
  const totalCount =
    residents.length + admissions.length + documents.length + tasks.length + visitors.length + rescues.length;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-[#172B3A]/50 backdrop-blur-xs p-4 pt-16">
      <div className="w-full max-w-md rounded-3xl bg-white border border-[#DCE4EA] shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-[#DCE4EA]">
          <Search className="h-4 w-4 text-[#123B4A]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Natural-language search: active residents, pending tasks, docs..."
            className="flex-1 text-xs font-medium text-[#172B3A] focus:outline-none"
          />
          <button type="button" onClick={onClose} className="text-[#556B7A] hover:text-[#172B3A]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-3 space-y-3">
          {!query.trim() ? (
            <div className="text-center text-xs text-[#556B7A] py-6 space-y-1">
              <p>Try natural-language queries like &ldquo;pending tasks&rdquo;, &ldquo;female residents&rdquo;, or a name/ID.</p>
              <Link href="/ai-assistant" onClick={onClose} className="text-[#123B4A] font-bold underline">
                Open Full AI Workspace Assistant
              </Link>
            </div>
          ) : loading ? (
            <p className="text-center text-xs text-[#556B7A] py-6">Searching authorized records...</p>
          ) : totalCount === 0 ? (
            <p className="text-center text-xs text-[#556B7A] py-6">No matching authorized records found.</p>
          ) : (
            <>
              {residents.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase text-[#556B7A] px-2">Residents</p>
                  {residents.map((r: any) => (
                    <Link
                      key={r.id}
                      href={`/residents/${r.id}`}
                      onClick={onClose}
                      className="flex items-center justify-between p-2 rounded-xl hover:bg-[#F5F7FA]"
                    >
                      <div className="flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 text-[#123B4A]" />
                        <div>
                          <p className="text-xs font-bold text-[#172B3A]">{r.full_name}</p>
                          <p className="text-[10px] text-[#556B7A]">{r.resident_number} • {r.resident_status}</p>
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-[#556B7A]" />
                    </Link>
                  ))}
                </div>
              )}

              {admissions.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase text-[#556B7A] px-2">Admissions</p>
                  {admissions.map((a: any) => (
                    <Link
                      key={a.id}
                      href="/admissions"
                      onClick={onClose}
                      className="flex items-center justify-between p-2 rounded-xl hover:bg-[#F5F7FA]"
                    >
                      <div className="flex items-center gap-2">
                        <UserCheck className="h-3.5 w-3.5 text-[#123B4A]" />
                        <div>
                          <p className="text-xs font-bold text-[#172B3A]">{a.resident_name}</p>
                          <p className="text-[10px] text-[#556B7A]">{a.admission_number} • {a.approval_status}</p>
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-[#556B7A]" />
                    </Link>
                  ))}
                </div>
              )}

              {documents.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase text-[#556B7A] px-2">Documents</p>
                  {documents.map((d: any) => (
                    <Link
                      key={d.id}
                      href="/documents"
                      onClick={onClose}
                      className="flex items-center justify-between p-2 rounded-xl hover:bg-[#F5F7FA]"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="h-3.5 w-3.5 text-emerald-600" />
                        <div>
                          <p className="text-xs font-bold text-[#172B3A]">{d.title}</p>
                          <p className="text-[10px] text-[#556B7A]">{d.document_type}</p>
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-[#556B7A]" />
                    </Link>
                  ))}
                </div>
              )}

              {tasks.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase text-[#556B7A] px-2">Tasks</p>
                  {tasks.map((t: any) => (
                    <Link
                      key={t.id}
                      href="/tasks"
                      onClick={onClose}
                      className="flex items-center justify-between p-2 rounded-xl hover:bg-[#F5F7FA]"
                    >
                      <div className="flex items-center gap-2">
                        <CheckSquare className="h-3.5 w-3.5 text-amber-600" />
                        <div>
                          <p className="text-xs font-bold text-[#172B3A]">{t.title}</p>
                          <p className="text-[10px] text-[#556B7A]">{t.priority} • {t.status}</p>
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-[#556B7A]" />
                    </Link>
                  ))}
                </div>
              )}

              {visitors.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase text-[#556B7A] px-2">Visitors</p>
                  {visitors.map((v: any) => (
                    <Link
                      key={v.id}
                      href="/visitors"
                      onClick={onClose}
                      className="flex items-center justify-between p-2 rounded-xl hover:bg-[#F5F7FA]"
                    >
                      <div className="flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 text-sky-600" />
                        <div>
                          <p className="text-xs font-bold text-[#172B3A]">{v.visitor_name}</p>
                          <p className="text-[10px] text-[#556B7A]">Visiting {v.resident_name || "NGO Desk"}</p>
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-[#556B7A]" />
                    </Link>
                  ))}
                </div>
              )}

              {rescues.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase text-[#556B7A] px-2">Rescue Cases</p>
                  {rescues.map((rc: any) => (
                    <Link
                      key={rc.id}
                      href="/rescue-cases"
                      onClick={onClose}
                      className="flex items-center justify-between p-2 rounded-xl hover:bg-[#F5F7FA]"
                    >
                      <div className="flex items-center gap-2">
                        <Ambulance className="h-3.5 w-3.5 text-[#EA580C]" />
                        <div>
                          <p className="text-xs font-bold text-[#172B3A]">{rc.person_identifier}</p>
                          <p className="text-[10px] text-[#556B7A]">{rc.case_number}</p>
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-[#556B7A]" />
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
