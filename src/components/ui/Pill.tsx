import type { HTMLAttributes, ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const pillVariants = cva(
  "inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-body-sm font-semibold select-none",
  {
    variants: {
      tone: {
        default: "bg-surface border border-line text-ink",
        love: "bg-primary-soft text-primary",
        accent: "bg-secondary-soft text-secondary",
        overlay: "bg-overlay text-primary-fg backdrop-blur-md",
      },
    },
    defaultVariants: {
      tone: "default",
    },
  },
);

export interface PillProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof pillVariants> {
  icon?: ReactNode;
}

export function Pill({ className, tone, icon, children, ...props }: PillProps) {
  return (
    <span className={cn(pillVariants({ tone }), className)} {...props}>
      {icon}
      {children}
    </span>
  );
}
