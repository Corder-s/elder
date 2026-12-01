import React from "react";

interface LogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  showText?: boolean;
}

export function Logo({ className = "", size = "md", showText = true }: LogoProps) {
  const sizeMap = {
    sm: "h-8 w-8",
    md: "h-11 w-11",
    lg: "h-14 w-14",
  };

  const textMap = {
    sm: { title: "text-base", subtitle: "text-[9px]" },
    md: { title: "text-lg", subtitle: "text-[10px]" },
    lg: { title: "text-2xl", subtitle: "text-xs" },
  };

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div
        className={`${sizeMap[size]} shrink-0 relative flex items-center justify-center rounded-2xl bg-[#E6F4F3] dark:bg-[#17303C] border border-[#BBE0DD] dark:border-[#1F3946] shadow-2xs`}
      >
        <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-4/5 h-4/5">
          <path
            d="M24 7L8 19V39C8 40.1 8.9 41 10 41H38C39.1 41 40 40.1 40 39V19L24 7Z"
            stroke="#123B4A"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="dark:stroke-[#89C9C3]"
          />
          <circle cx="19" cy="22" r="3" fill="#123B4A" className="dark:fill-[#89C9C3]" />
          <path
            d="M14 32C14 28 17 27 19 27C21 27 24 28 24 32"
            stroke="#123B4A"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="dark:stroke-[#89C9C3]"
          />
          <circle cx="29" cy="22" r="3" fill="#168C83" />
          <path d="M25 32C25 28 27.5 27 29 27C30.5 27 34 28 34 32" stroke="#168C83" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M6 34C8 38 14 43 24 43C34 43 40 38 42 34" stroke="#D97706" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col leading-tight">
          <span className={`${textMap[size].title} font-black tracking-tight text-[#172B3A] dark:text-[#F0F6F9]`}>
            ElderCare<span className="text-[#168C83]">OS</span>
          </span>
          <span className={`${textMap[size].subtitle} font-semibold tracking-wider uppercase text-[#516472] dark:text-[#9BB4C2]`}>
            Compassionate Care
          </span>
        </div>
      )}
    </div>
  );
}
