"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { MOTION_EASING, MOTION_TIMINGS } from "@/lib/motion";

interface LogoProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  showText?: boolean;
  showTagline?: boolean;
  stacked?: boolean;
  animateEntrance?: boolean;
}

export function Logo({
  className,
  size = "md",
  showText = true,
  showTagline = false,
  stacked = false,
  animateEntrance = false,
}: LogoProps) {
  const iconSizes = {
    sm: "h-9 w-9",
    md: "h-11 w-11",
    lg: "h-14 w-14",
    xl: "h-20 w-20",
  };

  const titleSizes = {
    sm: "text-base",
    md: "text-xl",
    lg: "text-2xl",
    xl: "text-3xl",
  };

  return (
    <motion.div
      initial={animateEntrance ? { opacity: 0, scale: 0.88 } : false}
      animate={animateEntrance ? { opacity: 1, scale: 1 } : undefined}
      transition={{ duration: MOTION_TIMINGS.logoReveal, ease: MOTION_EASING.smooth }}
      className={cn(
        "flex items-center gap-2.5 select-none",
        stacked && "flex-col text-center gap-2",
        className
      )}
    >
      {/* Reference-Aligned Cyan-to-Teal Rounded Square App Icon */}
      <div
        className={cn(
          "relative flex items-center justify-center rounded-[22%] shadow-floating shrink-0 overflow-hidden",
          iconSizes[size]
        )}
        style={{
          background: "linear-gradient(145deg, #10BDB9 0%, #008C95 55%, #006C78 100%)",
        }}
      >
        <svg
          viewBox="0 0 64 64"
          className="w-[74%] h-[74%]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Elderly Woman Silhouette (Left) */}
          <circle cx="23.5" cy="21.5" r="5.5" fill="#FFFFFF" />
          <circle cx="17" cy="18.5" r="2.6" fill="#DDF7F8" />
          <path
            d="M15.5 36.5C15.5 31.8 19.1 28.5 23.5 28.5C27.5 28.5 30.8 31.2 31.4 35"
            fill="#FFFFFF"
          />
          {/* Elderly Man Silhouette (Right) */}
          <circle cx="40.5" cy="20" r="6" fill="#FFFFFF" />
          <path
            d="M32.5 36.5C32.5 31.4 36.1 27.8 40.5 27.8C45.2 27.8 49 31.6 49 36.5"
            fill="#FFFFFF"
          />
          {/* Protective Cupped Hand / Caring Leaf Base */}
          <path
            d="M11 40.5C14.5 46.8 22.8 51.5 32 51.5C41.8 51.5 50.2 46.2 53.5 38.8C47.5 41.2 42 41.5 35.8 39.2C32.8 38.1 29.4 38.2 26.2 39.4C20.5 41.4 15.2 41.8 11 40.5Z"
            fill="#A8F0C6"
          />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              "font-black tracking-tight text-[#102B3B] dark:text-[#EBF9FA]",
              titleSizes[size]
            )}
          >
            ElderCare <span className="text-[#008C95] dark:text-[#10BDB9]">OS</span>
          </span>
          {showTagline && (
            <span className="text-[10px] font-bold tracking-[0.14em] text-[#4F6B7A] dark:text-[#8EB7C2] mt-1.5 uppercase">
              Care • Safety • Health • Governance
            </span>
          )}
        </div>
      )}
    </motion.div>
  );
}
