import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export interface TopBarProps {
  left?: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
  className?: string;
}

export function TopBar({ left, center, right, className }: TopBarProps) {
  return (
    <header
      className={cn(
        "grid min-h-12 grid-cols-[1fr_auto_1fr] items-center gap-2 py-2",
        className,
      )}
    >
      <div className="flex items-center justify-start gap-2">{left}</div>
      <div className="flex items-center justify-center">{center}</div>
      <div className="flex items-center justify-end gap-2">{right}</div>
    </header>
  );
}
