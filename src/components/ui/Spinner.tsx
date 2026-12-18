import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface SpinnerProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: "size-4",
  md: "size-6",
  lg: "size-8",
} as const;

export function Spinner({ size = "md", className }: SpinnerProps) {
  return (
    <Loader2
      aria-label="Đang tải"
      className={cn("animate-spin text-accent", SIZE_MAP[size], className)}
    />
  );
}
