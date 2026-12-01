import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, icon, ...props }, ref) => {
    if (icon) {
      return (
        <div className="relative flex items-center w-full">
          <div className="absolute left-3.5 text-[#4F6B7A] dark:text-[#8EB7C2] pointer-events-none flex items-center justify-center">
            {icon}
          </div>
          <input
            type={type}
            className={cn(
              "flex h-11 w-full rounded-2xl border border-[#CBEAEC] bg-white pl-10 pr-3.5 py-2 text-sm text-[#102B3B] shadow-card transition-all file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[#4F6B7A]/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10BDB9]/40 focus-visible:border-[#008C95] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#173B4B] dark:bg-[#0E2530] dark:text-[#EBF9FA] dark:placeholder:text-[#8EB7C2]/60",
              className
            )}
            ref={ref}
            {...props}
          />
        </div>
      );
    }

    return (
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-2xl border border-[#CBEAEC] bg-white px-3.5 py-2 text-sm text-[#102B3B] shadow-card transition-all file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[#4F6B7A]/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10BDB9]/40 focus-visible:border-[#008C95] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#173B4B] dark:bg-[#0E2530] dark:text-[#EBF9FA] dark:placeholder:text-[#8EB7C2]/60",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
