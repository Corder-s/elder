"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { AnimatePresence } from "framer-motion";
import { CheckCircle2, AlertTriangle, Info, X, AlertCircle } from "lucide-react";
import { AnimatedToast } from "@/components/motion/MotionPrimitives";

type ToastType = "success" | "error" | "warning" | "info";

interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: ToastType = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const styles: Record<ToastType, string> = {
    success:
      "bg-white border-[#4DBD75]/50 text-[#102B3B] dark:bg-[#0E2530] dark:border-[#4DBD75]/50 dark:text-[#EBF9FA]",
    error:
      "bg-white border-[#EF5350]/50 text-[#102B3B] dark:bg-[#0E2530] dark:border-[#EF5350]/50 dark:text-[#EBF9FA]",
    warning:
      "bg-white border-[#FFB52E]/50 text-[#102B3B] dark:bg-[#0E2530] dark:border-[#FFB52E]/50 dark:text-[#EBF9FA]",
    info: "bg-white border-[#CBEAEC] text-[#102B3B] dark:bg-[#0E2530] dark:border-[#173B4B] dark:text-[#EBF9FA]",
  };

  const icons: Record<ToastType, React.ReactNode> = {
    success: <CheckCircle2 className="h-4 w-4 text-[#4DBD75] shrink-0" />,
    error: <AlertCircle className="h-4 w-4 text-[#EF5350] shrink-0" />,
    warning: <AlertTriangle className="h-4 w-4 text-[#FFB52E] shrink-0" />,
    info: <Info className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9] shrink-0" />,
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none"
      >
        <AnimatePresence>
          {toasts.map((t) => (
            <AnimatedToast
              key={t.id}
              className={`pointer-events-auto p-3.5 rounded-2xl border shadow-soft flex items-start justify-between gap-2.5 text-xs font-semibold ${styles[t.type]}`}
            >
              <div className="flex items-start gap-2">
                {icons[t.type]}
                <span>{t.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </AnimatedToast>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}
