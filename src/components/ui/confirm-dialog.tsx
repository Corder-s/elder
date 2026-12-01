"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { Modal } from "./modal";
import { Button } from "./button";

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  loading = false,
}: ConfirmDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-sm p-5">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div
            className={`h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 ${
              destructive
                ? "bg-[#EF5350]/15 text-[#EF5350] dark:bg-rose-950/60"
                : "bg-[#DDF7F8] text-[#008C95] dark:bg-[#123341] dark:text-[#10BDB9]"
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">{title}</h3>
            <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] mt-1 leading-relaxed">
              {description}
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={destructive ? "destructive" : "default"}
            size="sm"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Processing..." : confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
