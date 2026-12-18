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
        "flex min-h-[52px] w-full items-center gap-2.5 rounded-[18px] bg-surface px-4 transition-colors focus-within:bg-surface-2",
        containerClassName,
      )}
    >
      {leftIcon ? (
        <span className="shrink-0 text-text-muted">{leftIcon}</span>
      ) : null}
      <input
        className={cn(
          "w-full bg-transparent text-body-sm text-text placeholder:text-text-subtle focus:outline-none",
          className,
        )}
        {...props}
      />
      {rightSlot ? <span className="shrink-0">{rightSlot}</span> : null}
    </div>
  );
}
