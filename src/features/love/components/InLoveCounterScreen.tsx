"use client";

import { useEffect, useMemo, useState } from "react";
import { Heart } from "lucide-react";
import { Avatar } from "@/components/ui";
import {
  calculateLoveDuration,
  formatIsoDateVi,
  getNextMilestone,
} from "@/features/love/lib/love-math";
import type { LoveMemberProfile } from "@/features/love/components/LoveHubSheet";

const STANDARD_CHECKPOINTS = [
  0, 30, 50, 100, 200, 300, 365, 400, 500, 730, 1000, 1095, 1461, 1826,
] as const;

function getMilestoneChapter(totalDays: number) {
  const next = getNextMilestone(totalDays);
  let prevDays = 0;
  for (const cp of STANDARD_CHECKPOINTS) {
    if (cp <= totalDays) {
      prevDays = cp;
    }
  }
  if (prevDays >= next.targetDays) {
    prevDays = Math.max(0, next.targetDays - 100);
  }
  const span = Math.max(1, next.targetDays - prevDays);
  const elapsed = Math.min(span, Math.max(0, totalDays - prevDays));
  const progressPercent = Math.round((elapsed / span) * 100);
  const prevLabel =
    prevDays === 0
      ? "Ngày đầu"
      : prevDays % 365 === 0
        ? `Tròn ${prevDays / 365} năm (${prevDays})`
        : `Mốc ${prevDays} ngày`;

  return {
    next,
    prevDays,
    prevLabel,
    progressPercent,
  };
}

export interface InLoveCounterScreenProps {
  loveStartDate: string;
  serverNowIso: string;
  currentUser: LoveMemberProfile;
  partner: LoveMemberProfile;
  partnerOnline?: boolean;
  latestPhotoUrl?: string | null;
  onOpenMoments: () => void;
}

export function InLoveCounterScreen({
  loveStartDate,
  serverNowIso,
  currentUser,
  partner,
  partnerOnline = true,
  latestPhotoUrl,
  onOpenMoments,
}: InLoveCounterScreenProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.parse(serverNowIso));

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs((prev) => prev + 1000);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const duration = useMemo(
    () =>
      calculateLoveDuration(
        new Date(`${loveStartDate}T00:00:00`),
        new Date(nowMs),
      ),
    [loveStartDate, nowMs],
  );

  const chapter = useMemo(
    () => getMilestoneChapter(duration.totalDays),
    [duration.totalDays],
  );

  const targetDateLabel = useMemo(() => {
    const start = new Date(`${loveStartDate}T00:00:00`);
    const target = new Date(
      start.getTime() + chapter.next.targetDays * 86_400_000,
    );
    const iso = `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, "0")}-${String(target.getDate()).padStart(2, "0")}`;
    return formatIsoDateVi(iso);
  }, [loveStartDate, chapter.next.targetDays]);

  const pad = (n: number) => String(n).padStart(2, "0");

  const durationParts: string[] = [];
  if (duration.years > 0) durationParts.push(`${duration.years} năm`);
  if (duration.months > 0) durationParts.push(`${duration.months} tháng`);
  durationParts.push(`${duration.days} ngày`);

  return (
    <div className="flex h-full min-h-0 flex-col justify-between py-1">
      {/* 1. Thẻ cặp đôi Editorial — chân dung lồng nhau cùng tỷ lệ + ảnh Locket mới nhất */}
      <div className="flex shrink-0 items-center justify-between gap-3 rounded-card border border-line bg-surface p-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex shrink-0 items-center -space-x-2.5">
            <Avatar
              src={partner.avatarUrl}
              name={partner.displayName}
              size="md"
              online={partnerOnline}
              className="border-2 border-surface"
            />
            <Avatar
              src={currentUser.avatarUrl}
              name={currentUser.displayName}
              size="md"
              className="border-2 border-surface"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-body-sm font-semibold text-ink">
              {partner.displayName} &amp; {currentUser.displayName}
            </p>
            <p className="truncate text-caption text-ink-sec tabular-nums">
              Từ {formatIsoDateVi(loveStartDate)} · {durationParts.join(", ")}
            </p>
          </div>
        </div>

        {latestPhotoUrl ? (
          <button
            type="button"
            onClick={onOpenMoments}
            aria-label="Mở khoảnh khắc mới nhất"
            className="size-11 shrink-0 overflow-hidden rounded-[14px] border border-line-strong bg-surface-high transition-transform active:scale-95 cursor-pointer"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={latestPhotoUrl}
              alt="Ảnh Locket mới nhất"
              className="size-full object-cover"
            />
          </button>
        ) : null}
      </div>

      {/* 2. Mặt đồng hồ Editorial phẳng (viền 3px --brand-primary trực tiếp trên nền canvas, 0 glow) */}
      <div className="my-1 flex min-h-0 flex-1 flex-col items-center justify-center gap-5">
        <div className="relative flex size-[236px] flex-col items-center justify-center rounded-full border-[3px] border-primary bg-transparent select-none">
          {/* Vòng khắc mảnh mặt đồng hồ (1px inset 9px) */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[9px] rounded-full border border-line"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[9px] left-1/2 h-2 w-px -translate-x-1/2 bg-line-strong"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[9px] left-1/2 h-2 w-px -translate-x-1/2 bg-line-strong"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-[9px] h-px w-2 -translate-y-1/2 bg-line-strong"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-[9px] h-px w-2 -translate-y-1/2 bg-line-strong"
          />

          <Heart
            className="mb-2 size-4 fill-primary text-primary"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span className="text-display tracking-[-0.04em] text-ink tabular-nums">
            {duration.totalDays}
          </span>
          <span className="mt-2 text-body-sm font-medium text-ink-sec">
            ngày bên nhau
          </span>
        </div>

        {/* Bộ đếm Giờ : Phút : Giây đặt mở trên nền canvas (không nhồi 6 ô StatCard) */}
        <div className="flex items-center justify-center gap-4 tabular-nums">
          <div className="flex items-baseline gap-1">
            <span className="text-body font-bold text-ink">
              {pad(duration.hours)}
            </span>
            <span className="text-caption font-medium text-ink-tert">giờ</span>
          </div>
          <span aria-hidden="true" className="h-3.5 w-px bg-line-strong" />
          <div className="flex items-baseline gap-1">
            <span className="text-body font-bold text-ink">
              {pad(duration.minutes)}
            </span>
            <span className="text-caption font-medium text-ink-tert">phút</span>
          </div>
          <span aria-hidden="true" className="h-3.5 w-px bg-line-strong" />
          <div className="flex items-baseline gap-1">
            <span className="text-body font-bold text-primary">
              {pad(duration.seconds)}
            </span>
            <span className="text-caption font-medium text-ink-tert">giây</span>
          </div>
        </div>
      </div>

      {/* 3. Thanh tiến độ cột mốc đúng mẫu số chặng (--brand-secondary) */}
      <div className="shrink-0 space-y-2.5 rounded-card border border-line bg-surface p-4">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-body-sm font-semibold text-ink tabular-nums">
            Còn {chapter.next.daysRemaining} ngày tới mốc {chapter.next.label}
          </p>
          <span className="shrink-0 text-caption font-medium text-ink-sec tabular-nums">
            {targetDateLabel}
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-high">
          <div
            className="h-full rounded-full bg-secondary transition-all duration-300"
            style={{ width: `${Math.max(4, chapter.progressPercent)}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-caption text-ink-tert tabular-nums">
          <span>{chapter.prevLabel}</span>
          <span className="font-semibold text-secondary">
            Hôm nay · {duration.totalDays}
          </span>
          <span>{chapter.next.label}</span>
        </div>
      </div>
    </div>
  );
}
