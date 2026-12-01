"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { MOTION_EASING } from "@/lib/motion";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  className,
}: ModalProps) {
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#102B3B]/50 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={MOTION_EASING.springModal}
            className={cn(
              "relative z-10 w-full max-w-lg transform overflow-hidden rounded-[28px] bg-white p-6 text-left shadow-2xl border border-[#CBEAEC] dark:bg-[#0E2530] dark:border-[#173B4B]",
              className
            )}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-4 top-4 rounded-full p-1.5 bg-[#F5FCFD] text-[#4F6B7A] hover:bg-[#DDF7F8] hover:text-[#006C78] dark:bg-[#123341] dark:text-[#8EB7C2] dark:hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            {title && (
              <div className="mb-4 pr-8">
                <h3 className="text-lg font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
                  {title}
                </h3>
                {description && (
                  <p className="mt-1 text-xs text-[#4F6B7A] dark:text-[#8EB7C2]">
                    {description}
                  </p>
                )}
              </div>
            )}

            <div>{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
