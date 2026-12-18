import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export interface FloatingActionProps {
  children: ReactNode;
  className?: string;
}

export function FloatingAction({ children, className }: FloatingActionProps) {
  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center pb-safe",
        className,
      )}
    >
      <div className="pointer-events-auto">{children}</div>
    </div>
  );
}
