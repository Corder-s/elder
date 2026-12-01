import * as React from "react";
import { FolderSearch } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex min-h-[260px] flex-col items-center justify-center rounded-3xl border border-dashed border-[#CBEAEC] bg-[#F5FCFD]/80 p-8 text-center dark:border-[#173B4B] dark:bg-[#0E2530]/60",
        className
      )}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#DDF7F8] text-[#008C95] dark:bg-[#123341] dark:text-[#10BDB9] shadow-card">
        {icon || <FolderSearch className="h-7 w-7" />}
      </div>
      <h3 className="mt-4 text-base font-extrabold text-[#102B3B] dark:text-[#EBF9FA]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-xs text-[#4F6B7A] dark:text-[#8EB7C2] leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button onClick={onAction} className="mt-5" size="sm">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
