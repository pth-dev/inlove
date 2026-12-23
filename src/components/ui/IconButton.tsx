import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const iconButtonVariants = cva(
  "inline-flex items-center justify-center rounded-full transition-transform active:scale-95 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas cursor-pointer select-none",
  {
    variants: {
      variant: {
        surface:
          "bg-surface border border-line text-ink-sec hover:bg-surface-high hover:text-ink",
        ghost:
          "bg-transparent text-ink-sec hover:bg-surface-high hover:text-ink",
        overlay: "bg-overlay text-primary-fg backdrop-blur-md",
        love: "bg-primary-soft text-primary",
      },
      size: {
        md: "size-11",
        lg: "size-12",
      },
    },
    defaultVariants: {
      variant: "surface",
      size: "md",
    },
  },
);

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label">,
    VariantProps<typeof iconButtonVariants> {
  label: string;
  icon: ReactNode;
}

export function IconButton({
  className,
  variant,
  size,
  label,
  icon,
  ...props
}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(iconButtonVariants({ variant, size }), className)}
      {...props}
    >
      {icon}
    </button>
  );
}
