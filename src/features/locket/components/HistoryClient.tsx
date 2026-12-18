"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, ChevronLeft, ChevronRight } from "lucide-react";
import { AppShell, ScreenHeader } from "@/components/layout";
import {
  Button,
  EmptyState,
  IconButton,
  SegmentedControl,
  Thumbnail,
} from "@/components/ui";
import type { LocketPhotoItem } from "@/features/locket/types";

export interface HistoryClientProps {
  photos: LocketPhotoItem[];
  initialYear: number;
  initialMonth: number;
}

const DAYS_OF_WEEK = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;

export function HistoryClient({
  photos,
  initialYear,
  initialMonth,
}: HistoryClientProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"grid" | "calendar">("calendar");
  const [cursor, setCursor] = useState<{ year: number; month: number }>({
    year: initialYear,
    month: initialMonth,
  });

  const changeMonth = (delta: number) => {
    setCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  // Bản đồ ngày -> ảnh mới nhất trong ngày của tháng đang xem
  const photosByDay = useMemo(() => {
    const map = new Map<number, LocketPhotoItem>();
    for (const photo of photos) {
      const d = new Date(photo.createdAt);
      if (d.getFullYear() === cursor.year && d.getMonth() === cursor.month) {
        const day = d.getDate();
        if (!map.has(day)) {
          map.set(day, photo);
        }
      }
    }
    return map;
  }, [photos, cursor.year, cursor.month]);

  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
  // Chuyển Chủ Nhật (0) thành 6, Thứ Hai (1) thành 0
  const firstWeekday = (new Date(cursor.year, cursor.month, 1).getDay() + 6) % 7;

  return (
    <div className="fixed inset-0 h-dvh w-full overflow-hidden bg-bg">
      <AppShell className="justify-between gap-2">
        <div className="flex shrink-0 flex-col gap-2">
          <ScreenHeader
            title="Kỷ niệm của mình"
            onBack={() => router.push("/")}
            className="py-1"
          />

          <div className="flex justify-center">
            <SegmentedControl
              value={mode}
              onChange={setMode}
              options={[
                { value: "grid", label: "Lưới" },
                { value: "calendar", label: "Lịch" },
              ]}
            />
          </div>
        </div>

        {photos.length === 0 ? (
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <EmptyState
              icon={<Camera className="size-6" strokeWidth={2} />}
              title="Chưa có bức ảnh nào"
              description="Chụp khoảnh khắc đầu tiên để lưu giữ cùng người ấy nhé."
              action={
                <Link href="/">
                  <Button icon={<Camera className="size-4" strokeWidth={2} />}>
                    Chụp ảnh ngay
                  </Button>
                </Link>
              }
            />
          </div>
        ) : mode === "calendar" ? (
          <section className="flex min-h-0 flex-1 flex-col justify-center gap-2">
            <div className="flex shrink-0 items-center justify-between px-1">
              <IconButton
                label="Tháng trước"
                variant="ghost"
                onClick={() => changeMonth(-1)}
                icon={<ChevronLeft className="size-5" strokeWidth={2} />}
              />
              <h2 className="text-body-sm font-bold text-text tabular-nums">
                Tháng {cursor.month + 1}, {cursor.year}
              </h2>
              <IconButton
                label="Tháng sau"
                variant="ghost"
                onClick={() => changeMonth(1)}
                icon={<ChevronRight className="size-5" strokeWidth={2} />}
              />
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {DAYS_OF_WEEK.map((day) => (
                <span
                  key={day}
                  className="text-[11px] font-semibold text-text-muted"
                >
                  {day}
                </span>
              ))}

              {Array.from({ length: firstWeekday }, (_, idx) => (
                <div key={`empty-${idx}`} aria-hidden="true" />
              ))}

              {Array.from({ length: daysInMonth }, (_, idx) => {
                const day = idx + 1;
                const item = photosByDay.get(day);
                return (
                  <Thumbnail
                    key={day}
                    src={item?.signedUrl}
                    alt={item?.caption ?? (item ? `Ảnh ngày ${day}` : undefined)}
                    label={String(day)}
                    hasReaction={item?.hasReaction}
                    onClick={
                      item ? () => router.push(`/photo/${item.id}`) : undefined
                    }
                    className="max-h-11"
                  />
                );
              })}
            </div>
          </section>
        ) : (
          <section className="min-h-0 flex-1 overflow-y-auto py-1">
            <div className="grid grid-cols-3 gap-2">
              {photos.map((photo) => (
                <Thumbnail
                  key={photo.id}
                  src={photo.signedUrl}
                  alt={photo.caption ?? `Ảnh từ ${photo.senderName}`}
                  hasReaction={photo.hasReaction}
                  onClick={() => router.push(`/photo/${photo.id}`)}
                />
              ))}
            </div>
          </section>
        )}

        <div className="flex shrink-0 justify-center pt-1">
          <Link href="/">
            <Button
              size="md"
              icon={<Camera className="size-4" strokeWidth={2} />}
            >
              Chụp ảnh
            </Button>
          </Link>
        </div>
      </AppShell>
    </div>
  );
}
