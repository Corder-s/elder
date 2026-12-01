import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#168C83] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none min-h-[40px]",
  {
    variants: {
      variant: {
        default:
          "bg-[#123B4A] text-white shadow-soft hover:bg-[#0F303C] active:scale-[0.98] dark:bg-[#168C83] dark:hover:bg-[#147A72]",
        purple:
          "bg-[#168C83] text-white hover:bg-[#147A72] active:scale-[0.98]",
        secondary:
          "bg-[#E6F4F3] text-[#123B4A] hover:bg-[#DDF0EE] dark:bg-[#17303C] dark:text-[#89C9C3]",
        outline:
          "border border-[#DCE4EA] bg-white text-[#172B3A] hover:bg-[#F5F7FA] dark:border-[#1F3946] dark:bg-[#12232D] dark:text-[#F0F6F9]",
        ghost:
          "text-[#516472] hover:bg-[#E6F4F3] hover:text-[#123B4A] dark:text-[#9BB4C2] dark:hover:bg-[#17303C]",
        destructive:
          "bg-[#DC3545] text-white hover:bg-[#B91C1C] active:scale-[0.98]",
        link: "text-[#168C83] underline-offset-4 hover:underline dark:text-[#47AEA5]",
      },
      size: {
        default: "h-11 px-5 py-2.5",
        sm: "h-9 rounded-xl px-3.5 text-xs min-h-[36px]",
        lg: "h-12 rounded-2xl px-6 text-base font-bold",
        icon: "h-11 w-11 rounded-xl",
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
