"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Heart } from "lucide-react";
import type { LoveDuration } from "@/features/love/lib/love-math";
import { cn } from "@/lib/utils/cn";

export interface LoveWaveOrbProps {
  duration: LoveDuration;
  /** Tiến trình tới mốc kỷ niệm tiếp theo (0..1) điều chỉnh mực sóng nước */
  progress: number;
  className?: string;
}

export function LoveWaveOrb({
  duration,
  progress,
  className,
}: LoveWaveOrbProps) {
  const prefersReducedMotion = useReducedMotion();
  const [mode, setMode] = useState<"days" | "clock">("days");

  // Giữ mực sóng trong vùng đẹp mắt (22%..78%)
  const clampedFill = Math.max(0.22, Math.min(0.78, progress));
  const waveTopPercent = Math.round((1 - clampedFill) * 100);
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <motion.button
      type="button"
      onClick={() => setMode((m) => (m === "days" ? "clock" : "days"))}
      whileTap={{ scale: 0.96 }}
      aria-label="Chạm để đổi giữa tổng số ngày và đồng hồ chi tiết"
      className={cn(
        "relative flex size-56 shrink-0 flex-col items-center justify-center overflow-hidden rounded-full border border-love/35 bg-surface/60 shadow-glow-love backdrop-blur-md cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-love",
        className,
      )}
    >
      {/* Hai lớp sóng nước hồng chuyển động ngược chiều nhau giống InLove */}
      <div
        aria-hidden="true"
        style={{ top: `${waveTopPercent}%` }}
        className="pointer-events-none absolute inset-x-0 bottom-0 transition-[top] duration-700 ease-out"
      >
        <div
          className={cn(
            "absolute -top-4 left-0 flex h-8 w-[200%]",
            !prefersReducedMotion && "animate-wave-slow",
          )}
        >
          <svg
            viewBox="0 0 200 24"
            preserveAspectRatio="none"
            className="h-full w-1/2 fill-love/25"
          >
            <path d="M0 12 Q 25 2, 50 12 T 100 12 T 150 12 T 200 12 L 200 24 L 0 24 Z" />
          </svg>
          <svg
            viewBox="0 0 200 24"
            preserveAspectRatio="none"
            className="h-full w-1/2 fill-love/25"
          >
            <path d="M0 12 Q 25 2, 50 12 T 100 12 T 150 12 T 200 12 L 200 24 L 0 24 Z" />
          </svg>
        </div>

        <div
          className={cn(
            "absolute -top-2.5 left-0 flex h-8 w-[200%]",
            !prefersReducedMotion && "animate-wave-fast",
          )}
        >
          <svg
            viewBox="0 0 200 24"
            preserveAspectRatio="none"
            className="h-full w-1/2 fill-love/40"
          >
            <path d="M0 12 Q 25 22, 50 12 T 100 12 T 150 12 T 200 12 L 200 24 L 0 24 Z" />
          </svg>
          <svg
            viewBox="0 0 200 24"
            preserveAspectRatio="none"
            className="h-full w-1/2 fill-love/40"
          >
            <path d="M0 12 Q 25 22, 50 12 T 100 12 T 150 12 T 200 12 L 200 24 L 0 24 Z" />
          </svg>
        </div>

        <div className="absolute inset-x-0 top-3 bottom-0 bg-gradient-to-b from-love/40 to-love/65" />
      </div>

      {/* Nội dung chữ chính nổi trên sóng nước */}
      <div className="relative z-10 flex flex-col items-center justify-center px-4 text-center">
        <Heart
          className="mb-1.5 size-5 fill-love text-love drop-shadow-sm"
          strokeWidth={2}
          aria-hidden="true"
        />

        <AnimatePresence mode="wait" initial={false}>
          {mode === "days" ? (
            <motion.div
              key="days"
              initial={{ opacity: 0, y: 8, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 380, damping: 28 }}
              className="flex flex-col items-center"
            >
              <span className="text-[62px] font-extrabold leading-none tracking-tight text-text tabular-nums drop-shadow-sm">
                {duration.totalDays}
              </span>
              <span className="mt-1.5 text-body-sm font-semibold text-text/90">
                ngày bên nhau
              </span>
            </motion.div>
          ) : (
            <motion.div
              key="clock"
              initial={{ opacity: 0, y: 8, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 380, damping: 28 }}
              className="flex flex-col items-center gap-1"
            >
              <span className="text-body-sm font-semibold text-text/90 tabular-nums">
                {duration.years} năm · {duration.months} tháng · {duration.days}{" "}
                ngày
              </span>
              <span className="text-title-lg font-extrabold tracking-wider text-text tabular-nums drop-shadow-sm">
                {pad(duration.hours)}:{pad(duration.minutes)}:
                {pad(duration.seconds)}
              </span>
              <span className="text-[11px] font-medium text-text/75">
                từng giây bên nhau
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.button>
  );
}
