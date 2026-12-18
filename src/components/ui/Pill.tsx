import type { HTMLAttributes, ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const pillVariants = cva(
  "inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-body-sm font-semibold select-none",
  {
    variants: {
      tone: {
        default: "bg-surface text-text",
        love: "bg-surface text-text",
        accent: "bg-accent text-accent-fg",
        overlay: "bg-overlay text-text backdrop-blur-md",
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
