import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-2xl text-sm font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10BDB9] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none min-h-[42px] active:scale-[0.97]",
  {
    variants: {
      variant: {
        default:
          "bg-teal-cta text-white shadow-floating hover:brightness-105",
        purple:
          "bg-teal-cta text-white shadow-floating hover:brightness-105",
        secondary:
          "bg-[#DDF7F8] text-[#006C78] hover:bg-[#CBEAEC] dark:bg-[#123341] dark:text-[#10BDB9] dark:hover:bg-[#173B4B]",
        outline:
          "border border-[#CBEAEC] bg-white text-[#102B3B] hover:bg-[#F5FCFD] dark:border-[#173B4B] dark:bg-[#0E2530] dark:text-[#EBF9FA] dark:hover:bg-[#123341]",
        ghost:
          "text-[#4F6B7A] hover:bg-[#DDF7F8]/70 hover:text-[#006C78] dark:text-[#8EB7C2] dark:hover:bg-[#123341]",
        destructive:
          "bg-[#EF5350] text-white shadow-soft hover:bg-[#E53935]",
        link: "text-[#008C95] underline-offset-4 hover:underline dark:text-[#10BDB9]",
      },
      size: {
        default: "h-11 px-5 py-2.5",
        sm: "h-9 rounded-xl px-3.5 text-xs min-h-[36px]",
        lg: "h-12 rounded-full px-6 text-base font-bold",
        icon: "h-11 w-11 rounded-2xl",
        pill: "h-11 rounded-full px-6",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
