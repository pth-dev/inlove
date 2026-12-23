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
        "flex flex-col items-center justify-center rounded-card border border-line bg-surface px-2.5 py-2.5 text-center",
        className,
      )}
    >
      <span className="text-body font-bold text-ink tabular-nums">{value}</span>
      <span className="text-caption text-ink-sec">{label}</span>
    </div>
  );
}
