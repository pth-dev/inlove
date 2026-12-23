import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
  containerClassName?: string;
}

export function Input({
  className,
  containerClassName,
  leftIcon,
  rightSlot,
  ...props
}: InputProps) {
  return (
    <div
      className={cn(
        "flex min-h-12 w-full items-center gap-2.5 rounded-2xl border border-line bg-surface-high px-4 transition-colors focus-within:border-line-strong",
        containerClassName,
      )}
    >
      {leftIcon ? (
        <span className="shrink-0 text-ink-sec">{leftIcon}</span>
      ) : null}
      <input
        className={cn(
          "w-full bg-transparent text-body-sm text-ink placeholder:text-ink-tert focus:outline-none",
          className,
        )}
        {...props}
      />
      {rightSlot ? <span className="shrink-0">{rightSlot}</span> : null}
    </div>
  );
}
