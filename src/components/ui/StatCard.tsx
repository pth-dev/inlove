import { cn } from "@/lib/utils/cn";

export interface StatCardProps {
  value: string | number;
  label: string;
  className?: string;
}

export function StatCard({ value, label, className }: StatCardProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-card bg-surface border border-border px-2 py-2 text-center",
        className,
      )}
    >
      <span className="text-body font-bold text-text tabular-nums">
        {value}
      </span>
      <span className="text-caption text-text-muted">{label}</span>
    </div>
  );
}
