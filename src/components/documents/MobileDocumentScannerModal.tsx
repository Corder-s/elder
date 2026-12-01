"use client";

import React, { useState, useRef } from "react";
import { motion } from "framer-motion";
import { Camera, Upload, RotateCw, Crop, Plus, CheckCircle2, AlertTriangle, RefreshCw } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AnimatedProgress } from "@/components/motion/MotionPrimitives";

interface PageItem {
  id: string;
  file: File;
  previewUrl: string | null;
  rotation: number;
  cropped: boolean;
}

interface MobileDocumentScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  residents: Array<{ id: string; full_name: string }>;
  onCompleted: () => Promise<void> | void;
}

export function MobileDocumentScannerModal({
  isOpen,
  onClose,
  residents,
  onCompleted,
}: MobileDocumentScannerModalProps) {
  const [pages, setPages] = useState<PageItem[]>([]);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("admission");
  const [residentId, setResidentId] = useState("");
  const [sendToAi, setSendToAi] = useState(true);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const cameraRef = useRef<HTMLInputElement | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);

  const addFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    setError(null);
    const items: PageItem[] = Array.from(fileList).map((file, idx) => ({
      id: `${Date.now()}-${idx}`,
      file,
      previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
      rotation: 0,
      cropped: false,
    }));
    setPages((prev) => [...prev, ...items]);
    if (!title && items[0]) setTitle(items[0].file.name.replace(/\.[^.]+$/, ""));
  };

  const rotatePage = (id: string) => {
    setPages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, rotation: (p.rotation + 90) % 360 } : p))
    );
  };

  const toggleCrop = (id: string) => {
    setPages((prev) => prev.map((p) => (p.id === id ? { ...p, cropped: !p.cropped } : p)));
  };

  const processCanvasTransform = async (item: PageItem): Promise<File> => {
    if (!item.previewUrl || (item.rotation === 0 && !item.cropped)) {
      return item.file;
    }
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const margin = item.cropped ? 0.08 : 0;
        const sx = img.width * margin;
        const sy = img.height * margin;
        const sw = img.width * (1 - 2 * margin);
        const sh = img.height * (1 - 2 * margin);
        const sideways = item.rotation === 90 || item.rotation === 270;

        const canvas = document.createElement("canvas");
        canvas.width = sideways ? sh : sw;
        canvas.height = sideways ? sw : sh;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(item.file);

        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((item.rotation * Math.PI) / 180);
        ctx.drawImage(img, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);

        canvas.toBlob(
          (blob) => {
            if (!blob) return resolve(item.file);
            resolve(new File([blob], item.file.name, { type: "image/jpeg" }));
          },
          "image/jpeg",
          0.9
        );
      };
      img.onerror = () => resolve(item.file);
      img.src = item.previewUrl!;
    });
  };

  const handleUploadAll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pages.length === 0) {
      setError("Capture a photo or choose a gallery/PDF file first.");
      return;
    }
    setSubmitting(true);
    setError(null);
    setProgress(10);

    try {
      for (let i = 0; i < pages.length; i++) {
        const p = pages[i];
        setStatusLabel(`Preparing page ${i + 1} of ${pages.length}...`);
        const fileToUpload = await processCanvasTransform(p);
        const pageTitle =
          pages.length > 1 ? `${title.trim() || "Scanned Doc"} (Page ${i + 1})` : title.trim() || fileToUpload.name;

        const intentRes = await fetch("/api/documents/upload-intents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: pageTitle,
            documentType: category,
            fileName: fileToUpload.name,
            fileSizeBytes: fileToUpload.size,
            mimeType: fileToUpload.type || "image/jpeg",
            residentId: residentId || null,
            isConfidential: false,
          }),
        });
        const intentData = await intentRes.json();
        if (!intentRes.ok) throw new Error(intentData.error || "Upload initiation failed");
        setProgress(Math.round(((i + 0.4) / pages.length) * 80));

        const putRes = await fetch(intentData.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": fileToUpload.type || "image/jpeg" },
          body: fileToUpload,
        });
        if (!putRes.ok) throw new Error(`Storage upload failed (${putRes.status})`);
        setProgress(Math.round(((i + 0.7) / pages.length) * 80));

        setStatusLabel(`Running malware & magic-byte security scan (Page ${i + 1})...`);
        const compRes = await fetch(`/api/documents/${intentData.document.id}/complete-upload`, {
          method: "POST",
        });
        const compData = await compRes.json();
        if (!compRes.ok) throw new Error(compData.error || "Security scan rejected upload");

        if (sendToAi) {
          setStatusLabel(`Queuing page ${i + 1} for OCR & AI Review...`);
          await fetch("/api/document-intelligence/process", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ documentId: intentData.document.id, runImmediately: true }),
          });
        }
      }

      setProgress(100);
      setStatusLabel("Completed! Document secured and queued.");
      setPages([]);
      setTitle("");
      await onCompleted();
      onClose();
    } catch (err: any) {
      setError(err.message || "Scan upload failed. You can retry without losing captured pages.");
      setStatusLabel(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-sm p-5 max-h-[90vh] overflow-y-auto">
      <div className="space-y-3">
        <div>
          <h3 className="text-base font-black text-[#102B3B]">Mobile Document Scanner</h3>
          <p className="text-[11px] text-[#4F6B7A]">
            Camera capture, multi-page scan, rotate/crop, malware scan &amp; OCR queue
          </p>
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-[#FFE4E6] text-[#E11D48] text-xs flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        {statusLabel && (
          <div className="p-3 rounded-2xl bg-[#DDF7F8] dark:bg-[#123341] text-[#006C78] dark:text-[#10BDB9] text-xs font-bold space-y-2">
            <div className="flex items-center gap-2">
              {progress === 100 ? <CheckCircle2 className="h-4 w-4 text-[#4DBD75]" /> : <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
              <span>{statusLabel} ({progress}%)</span>
            </div>
            <AnimatedProgress value={progress} max={100} />
          </div>
        )}

        <form onSubmit={handleUploadAll} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="p-3 rounded-2xl bg-[#F5FCFD] border border-[#CBEAEC] flex flex-col items-center gap-1 text-xs font-bold text-[#008C95]"
            >
              <Camera className="h-5 w-5" />
              <span>Camera Capture</span>
            </button>
            <button
              type="button"
              onClick={() => galleryRef.current?.click()}
              className="p-3 rounded-2xl bg-[#F5FCFD] border border-[#CBEAEC] flex flex-col items-center gap-1 text-xs font-bold text-[#102B3B]"
            >
              <Upload className="h-5 w-5" />
              <span>Gallery / PDF</span>
            </button>
          </div>

          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => addFiles(e.target.files)}
          />
          <input
            ref={galleryRef}
            type="file"
            multiple
            accept="application/pdf,image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => addFiles(e.target.files)}
          />

          {pages.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#4F6B7A]">
                <span>Captured Pages ({pages.length})</span>
                <button
                  type="button"
                  onClick={() => galleryRef.current?.click()}
                  className="text-[#008C95] flex items-center gap-1"
                >
                  <Plus className="h-3 w-3" /> Add Page
                </button>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {pages.map((p, i) => (
                  <div key={p.id} className="p-2 rounded-2xl bg-[#F5FCFD] border border-[#CBEAEC] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 relative overflow-hidden">
                      {p.previewUrl ? (
                        <div className="relative h-12 w-12 rounded-xl overflow-hidden shrink-0 border border-[#CBEAEC]">
                          <img
                            src={p.previewUrl}
                            alt={`Page ${i + 1}`}
                            className="h-12 w-12 object-cover"
                            style={{
                              transform: `rotate(${p.rotation}deg) ${p.cropped ? "scale(0.88)" : ""}`,
                            }}
                          />
                          {submitting && (
                            <motion.div
                              animate={{ y: [0, 44, 0] }}
                              transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                              className="absolute inset-x-0 top-0 h-0.5 bg-[#10BDB9] shadow-glow"
                            />
                          )}
                        </div>
                      ) : (
                        <div className="h-12 w-12 rounded-xl bg-[#DDF7F8] flex items-center justify-center text-[10px] font-black text-[#008C95]">
                          PDF
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#102B3B] truncate">Page {i + 1}: {p.file.name}</p>
                        <p className="text-[10px] text-[#4F6B7A]">
                          {p.rotation}° {p.cropped ? "• Margin Cropped" : ""}
                        </p>
                      </div>
                    </div>
                    {p.previewUrl && (
                      <div className="flex gap-1">
                        <button type="button" onClick={() => rotatePage(p.id)} className="p-1.5 rounded-lg bg-white border border-[#CBEAEC]" title="Rotate 90°">
                          <RotateCw className="h-3.5 w-3.5 text-[#008C95]" />
                        </button>
                        <button type="button" onClick={() => toggleCrop(p.id)} className={`p-1.5 rounded-lg border ${p.cropped ? "bg-[#008C95] text-white border-[#008C95]" : "bg-white text-[#102B3B] border-[#CBEAEC]"}`} title="Margin Crop">
                          <Crop className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <Input placeholder="Document Title" value={title} onChange={(e) => setTitle(e.target.value)} />

          <div className="grid grid-cols-2 gap-2">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="h-9 rounded-xl border border-[#CBEAEC] bg-[#F5FCFD] px-2 text-xs">
              <option value="admission">Admission / Form</option>
              <option value="medical">Medical / Rx</option>
              <option value="identity">Identity Proof</option>
              <option value="financial">Expense Receipt</option>
              <option value="rescue">Rescue Record</option>
              <option value="general">Other</option>
            </select>
            <select value={residentId} onChange={(e) => setResidentId(e.target.value)} className="h-9 rounded-xl border border-[#CBEAEC] bg-[#F5FCFD] px-2 text-xs">
              <option value="">Org-wide / No Resident</option>
              {residents.map((r) => (
                <option key={r.id} value={r.id}>{r.full_name}</option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-[#102B3B]">
            <input type="checkbox" checked={sendToAi} onChange={(e) => setSendToAi(e.target.checked)} />
            Auto-queue for OCR &amp; AI Extraction Review
          </label>

          <Button type="submit" disabled={submitting} className="w-full h-11 rounded-2xl bg-[#008C95] text-white font-bold text-xs">
            {submitting ? "Scanning & Uploading..." : error ? "Retry Upload & Scan" : "Upload, Scan & Process"}
          </Button>
        </form>
      </div>
    </Modal>
  );
}
