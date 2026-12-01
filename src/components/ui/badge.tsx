import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-[#10BDB9] focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-[#008C95] text-white dark:bg-[#10BDB9] dark:text-[#062128]",
        secondary: "border-transparent bg-[#DDF7F8] text-[#006C78] dark:bg-[#123341] dark:text-[#10BDB9]",
        outline: "text-[#4F6B7A] border-[#CBEAEC] dark:text-[#8EB7C2] dark:border-[#173B4B]",
        success: "border-transparent bg-[#4DBD75]/15 text-[#227D44] dark:bg-[#4DBD75]/20 dark:text-[#7CE0A0]",
        warning: "border-transparent bg-[#FFB52E]/20 text-[#9B6300] dark:bg-[#FFB52E]/20 dark:text-[#FFD27D]",
        danger: "border-transparent bg-[#EF5350]/15 text-[#C62828] dark:bg-[#EF5350]/20 dark:text-[#FF8A80]",
        destructive: "border-transparent bg-[#EF5350]/15 text-[#C62828] dark:bg-[#EF5350]/20 dark:text-[#FF8A80]",
        info: "border-transparent bg-[#DDF7F8] text-[#008C95] dark:bg-[#123341] dark:text-[#10BDB9]",
        purple: "border-transparent bg-[#DDF7F8] text-[#006C78] dark:bg-[#123341] dark:text-[#10BDB9]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
