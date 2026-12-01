import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-[#123B4A] text-white dark:bg-[#168C83]",
        secondary: "border-transparent bg-[#E6F4F3] text-[#123B4A] dark:bg-[#17303C] dark:text-[#89C9C3]",
        outline: "text-[#516472] border-[#DCE4EA] dark:text-[#9BB4C2] dark:border-[#1F3946]",
        success: "border-transparent bg-[#DCFCE7] text-[#15803D] dark:bg-emerald-950/70 dark:text-emerald-300",
        warning: "border-transparent bg-[#FEF3C7] text-[#B45309] dark:bg-amber-950/70 dark:text-amber-300",
        danger: "border-transparent bg-[#FEE2E2] text-[#DC3545] dark:bg-rose-950/70 dark:text-rose-300",
        destructive: "border-transparent bg-[#FEE2E2] text-[#DC3545] dark:bg-rose-950/70 dark:text-rose-300",
        info: "border-transparent bg-[#E0F2FE] text-[#0369A1] dark:bg-sky-950/70 dark:text-sky-300",
        purple: "border-transparent bg-[#E6F4F3] text-[#123B4A] dark:bg-[#17303C] dark:text-[#89C9C3]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
  VariantProps<typeof badgeVariants> { }

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
