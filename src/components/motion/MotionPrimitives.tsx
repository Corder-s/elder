"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Eye, EyeOff, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { MOTION_EASING, MOTION_TIMINGS, triggerHaptic } from "@/lib/motion";

export function AnimatedPage({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: MOTION_TIMINGS.pageTransition, ease: MOTION_EASING.smooth }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedCard({
  children,
  className,
  index = 0,
  hoverLift = false,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  index?: number;
  hoverLift?: boolean;
  onClick?: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: MOTION_TIMINGS.cardEntrance,
        delay: Math.min(index * 0.05, 0.35),
        ease: MOTION_EASING.smooth,
      }}
      whileHover={hoverLift ? { y: -2, transition: { duration: 0.16 } } : undefined}
      whileTap={onClick ? { scale: 0.985 } : undefined}
      onClick={onClick}
      className={cn(
        "rounded-3xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] shadow-card",
        className
      )}
    >
      {children}
    </motion.div>
  );
}

export interface AnimatedButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "gradient" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  haptic?: boolean;
}

export function AnimatedButton({
  children,
  className,
  variant = "gradient",
  size = "md",
  loading = false,
  disabled,
  haptic = true,
  onClick,
  ...props
}: AnimatedButtonProps) {
  const variantStyles = {
    gradient:
      "bg-teal-cta text-white shadow-floating hover:brightness-105 border border-transparent",
    secondary:
      "bg-[#DDF7F8] text-[#006C78] hover:bg-[#CBEAEC] dark:bg-[#123341] dark:text-[#10BDB9] dark:hover:bg-[#173B4B]",
    outline:
      "bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] text-[#102B3B] dark:text-[#EBF9FA] hover:bg-[#F5FCFD] dark:hover:bg-[#123341]",
    ghost:
      "bg-transparent text-[#008C95] dark:text-[#10BDB9] hover:bg-[#DDF7F8]/60 dark:hover:bg-[#123341]",
    danger: "bg-[#EF5350] text-white shadow-soft hover:bg-[#E53935]",
  };

  const sizeStyles = {
    sm: "h-9 px-4 text-xs rounded-xl",
    md: "h-11 px-5 text-sm rounded-2xl",
    lg: "h-12 px-6 text-sm rounded-full",
  };

  return (
    <motion.button
      whileTap={disabled || loading ? undefined : { scale: 0.97 }}
      transition={{ duration: MOTION_TIMINGS.buttonPress }}
      disabled={disabled || loading}
      onClick={(e) => {
        if (haptic && !disabled && !loading) triggerHaptic(8);
        onClick?.(e);
      }}
      className={cn(
        "relative inline-flex items-center justify-center gap-2 font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10BDB9] disabled:opacity-55 disabled:pointer-events-none select-none touch-target overflow-hidden",
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...(props as any)}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin shrink-0" /> : null}
      {children}
    </motion.button>
  );
}

export interface AnimatedInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: React.ReactNode;
  error?: string | null;
  togglePassword?: boolean;
}

export function AnimatedInput({
  label,
  icon,
  error,
  togglePassword = false,
  type = "text",
  className,
  id,
  ...props
}: AnimatedInputProps) {
  const [focused, setFocused] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const inputType = togglePassword ? (showPwd ? "text" : "password") : type;

  return (
    <div className="space-y-1.5 w-full text-left">
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-bold text-[#102B3B] dark:text-[#EBF9FA] pl-1"
        >
          {label}
        </label>
      )}
      <div
        className={cn(
          "relative flex items-center w-full rounded-2xl bg-white dark:bg-[#0E2530] border transition-all duration-200 shadow-card",
          focused
            ? "border-[#008C95] ring-2 ring-[#10BDB9]/30 dark:border-[#10BDB9]"
            : error
            ? "border-[#EF5350] ring-2 ring-[#EF5350]/20"
            : "border-[#CBEAEC] dark:border-[#173B4B]",
          className
        )}
      >
        {icon && (
          <div
            className={cn(
              "pl-3.5 transition-colors flex items-center justify-center shrink-0",
              focused ? "text-[#008C95] dark:text-[#10BDB9]" : "text-[#4F6B7A] dark:text-[#8EB7C2]"
            )}
          >
            {icon}
          </div>
        )}
        <input
          id={id}
          type={inputType}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          className={cn(
            "w-full h-12 bg-transparent text-sm font-medium text-[#102B3B] dark:text-[#EBF9FA] placeholder:text-[#4F6B7A]/65 dark:placeholder:text-[#8EB7C2]/60 focus:outline-none",
            icon ? "pl-3" : "pl-4",
            togglePassword ? "pr-11" : "pr-4"
          )}
          {...props}
        />
        {togglePassword && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => setShowPwd((v) => !v)}
            aria-label={showPwd ? "Hide password" : "Show password"}
            className="absolute right-3 p-1.5 rounded-lg text-[#4F6B7A] hover:text-[#008C95] dark:text-[#8EB7C2] dark:hover:text-[#10BDB9]"
          >
            {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </motion.button>
        )}
      </div>
      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="text-[11px] font-semibold text-[#EF5350] pl-1"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

export function AnimatedModal({
  isOpen,
  onClose,
  title,
  description,
  children,
  className,
}: {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", onKey);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", onKey);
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
            onClick={onClose}
            className="fixed inset-0 bg-[#102B3B]/50 backdrop-blur-xs"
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
              "relative z-10 w-full max-w-lg rounded-[28px] bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] p-6 shadow-2xl",
              className
            )}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="absolute right-4 top-4 h-8 w-8 rounded-full bg-[#F5FCFD] dark:bg-[#123341] flex items-center justify-center text-[#4F6B7A] hover:text-[#102B3B] dark:text-[#8EB7C2] dark:hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
            {title && (
              <div className="mb-4 pr-8">
                <h3 className="text-lg font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
                  {title}
                </h3>
                {description && (
                  <p className="mt-1 text-xs text-[#4F6B7A] dark:text-[#8EB7C2]">{description}</p>
                )}
              </div>
            )}
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function AnimatedBottomSheet({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#102B3B]/50 backdrop-blur-xs"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            transition={MOTION_EASING.springModal}
            className="relative z-10 w-full max-w-md rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B] p-5 pb-7 shadow-2xl"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#CBEAEC] dark:bg-[#173B4B] sm:hidden" />
            <div className="flex items-center justify-between pb-3 border-b border-[#CBEAEC] dark:border-[#173B4B] mb-4">
              <div>
                {title && (
                  <h3 className="text-base font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
                    {title}
                  </h3>
                )}
                {subtitle && (
                  <p className="text-[11px] text-[#4F6B7A] dark:text-[#8EB7C2]">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="h-8 w-8 rounded-full bg-[#F5FCFD] dark:bg-[#123341] flex items-center justify-center text-[#4F6B7A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function AnimatedTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  layoutId = "eldercare-tabs",
  className,
}: {
  tabs: Array<{ id: T; label: string }>;
  activeTab: T;
  onChange: (id: T) => void;
  layoutId?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-1 p-1 rounded-2xl bg-white dark:bg-[#0E2530] border border-[#CBEAEC] dark:border-[#173B4B]",
        className
      )}
    >
      {tabs.map((tab) => {
        const active = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onChange(tab.id);
            }}
            className={cn(
              "relative flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-colors z-10",
              active
                ? "text-white"
                : "text-[#4F6B7A] hover:text-[#102B3B] dark:text-[#8EB7C2] dark:hover:text-white"
            )}
          >
            {active && (
              <motion.div
                layoutId={layoutId}
                transition={MOTION_EASING.springTab}
                className="absolute inset-0 rounded-xl bg-teal-cta shadow-soft -z-10"
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function AnimatedToast({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.96 }}
      transition={MOTION_EASING.springSoft}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedCounter({
  value,
  prefix = "",
  suffix = "",
  durationMs = 550,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
}) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (prefersReduced || !Number.isFinite(value)) {
      setDisplay(value);
      return;
    }
    const startVal = 0;
    const startTime = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + (value - startVal) * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, durationMs, prefersReduced]);

  return (
    <span>
      {prefix}
      {display.toLocaleString()}
      {suffix}
    </span>
  );
}

export function AnimatedProgress({
  value,
  max = 100,
  className,
}: {
  value: number;
  max?: number;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0));
  return (
    <div
      className={cn(
        "h-2.5 w-full rounded-full bg-[#DDF7F8] dark:bg-[#123341] overflow-hidden",
        className
      )}
    >
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: pct / 100 }}
        transition={{ duration: 0.5, ease: MOTION_EASING.smooth }}
        style={{ transformOrigin: "left center" }}
        className="h-full w-full rounded-full bg-teal-cta"
      />
    </div>
  );
}

export function SkeletonLoader({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl bg-[#DDF7F8]/70 dark:bg-[#123341]",
        className
      )}
    >
      <div
        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/60 dark:via-white/10 to-transparent"
        style={{ animation: "shimmer 1.6s linear infinite" }}
      />
    </div>
  );
}

export function SuccessCheckmark({ size = 56 }: { size?: number }) {
  return (
    <motion.div
      initial={{ scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={MOTION_EASING.springSoft}
      style={{ width: size, height: size }}
      className="mx-auto rounded-full bg-[#4DBD75]/15 border-2 border-[#4DBD75] flex items-center justify-center text-[#4DBD75] shadow-soft"
    >
      <motion.div
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ delay: 0.14, duration: 0.35, ease: MOTION_EASING.smooth }}
      >
        <Check className="h-7 w-7 stroke-[3]" />
      </motion.div>
    </motion.div>
  );
}
