"use client";

import { useState, type FormEvent } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { formatIsoDateVi } from "@/features/love/lib/love-math";
import type { LoveMilestoneView } from "@/features/love/components/LoveHubSheet";
import type { BucketItem } from "@/features/memories/types";
import { cn } from "@/lib/utils/cn";

export interface JournalBucketScreenProps {
  milestones: LoveMilestoneView[];
  bucketItems: BucketItem[];
  serverNowIso: string;
  onCreateBucketItem: (title: string) => Promise<{ error?: string }>;
  onToggleBucketItem: (id: string, isCompleted: boolean) => Promise<void>;
  onDeleteBucketItem: (id: string) => Promise<void>;
  onCreateMilestone: (input: {
    title: string;
    description?: string | null;
    eventDate: string;
    coverPath?: string | null;
    isRecurring: boolean;
  }) => Promise<{ error?: string }>;
  onDeleteMilestone: (id: string) => Promise<void>;
}

export function JournalBucketScreen({
  milestones,
  bucketItems,
  serverNowIso,
  onCreateBucketItem,
  onToggleBucketItem,
  onDeleteBucketItem,
  onCreateMilestone,
  onDeleteMilestone,
}: JournalBucketScreenProps) {
  const [bucketTitle, setBucketTitle] = useState("");
  const [addingBucket, setAddingBucket] = useState(false);
  const [bucketError, setBucketError] = useState<string | null>(null);

  const [showAddMilestone, setShowAddMilestone] = useState(false);
  const [mTitle, setMTitle] = useState("");
  const [mDate, setMDate] = useState(serverNowIso.slice(0, 10));
  const [mDesc, setMDesc] = useState("");
  const [savingMilestone, setSavingMilestone] = useState(false);
  const [milestoneError, setMilestoneError] = useState<string | null>(null);

  const completedCount = bucketItems.filter((i) => i.isCompleted).length;
  const totalBucket = bucketItems.length;
  const progressPct =
    totalBucket > 0 ? Math.round((completedCount / totalBucket) * 100) : 0;

  const handleAddBucket = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = bucketTitle.trim();
    if (!trimmed || addingBucket) return;
    setAddingBucket(true);
    setBucketError(null);
    const res = await onCreateBucketItem(trimmed);
    setAddingBucket(false);
    if (res.error) {
      setBucketError(res.error);
      return;
    }
    setBucketTitle("");
  };

  const handleAddMilestone = async (e: FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim() || savingMilestone) return;
    setSavingMilestone(true);
    setMilestoneError(null);
    const res = await onCreateMilestone({
      title: mTitle.trim(),
      description: mDesc.trim() || null,
      eventDate: mDate,
      coverPath: null,
      isRecurring: false,
    });
    setSavingMilestone(false);
    if (res.error) {
      setMilestoneError(res.error);
      return;
    }
    setMTitle("");
    setMDesc("");
    setShowAddMilestone(false);
  };

  return (
    <div className="no-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto pb-2">
      {/* 1. Bucket List với thanh tiến độ --status-success */}
      <section className="space-y-3 rounded-card border border-line bg-surface p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h1 className="text-body font-bold text-ink">
            Dự định làm cùng nhau
          </h1>
          <span className="text-caption font-semibold text-online tabular-nums">
            {totalBucket > 0
              ? `${completedCount} / ${totalBucket} hoàn thành`
              : "Chưa có mục nào"}
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-high">
          <div
            className="h-full rounded-full bg-online transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <form onSubmit={(e) => void handleAddBucket(e)}>
          <Input
            value={bucketTitle}
            onChange={(e) => setBucketTitle(e.target.value)}
            placeholder="Thêm điều hai đứa muốn làm..."
            maxLength={160}
            rightSlot={
              <button
                type="submit"
                disabled={addingBucket || !bucketTitle.trim()}
                aria-label="Thêm vào danh sách"
                className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-fg transition-transform active:scale-95 disabled:opacity-45 cursor-pointer"
              >
                <Plus className="size-4" strokeWidth={2.2} />
              </button>
            }
          />
        </form>

        {bucketError ? (
          <p className="text-caption text-danger">{bucketError}</p>
        ) : null}

        {bucketItems.length > 0 ? (
          <div className="space-y-1.5">
            {bucketItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2.5 rounded-2xl border border-line bg-surface-high px-3 py-2.5"
              >
                <button
                  type="button"
                  onClick={() =>
                    void onToggleBucketItem(item.id, !item.isCompleted)
                  }
                  aria-label={
                    item.isCompleted
                      ? "Đánh dấu chưa hoàn thành"
                      : "Đánh dấu đã hoàn thành"
                  }
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer",
                    item.isCompleted
                      ? "border-online bg-online text-primary-fg"
                      : "border-line-strong bg-transparent text-transparent",
                  )}
                >
                  <Check className="size-3.5" strokeWidth={2.8} />
                </button>
                <span
                  className={cn(
                    "flex-1 text-body-sm font-medium",
                    item.isCompleted
                      ? "text-ink-tert line-through"
                      : "text-ink",
                  )}
                >
                  {item.title}
                </span>
                <button
                  type="button"
                  onClick={() => void onDeleteBucketItem(item.id)}
                  aria-label="Xóa mục"
                  className="flex size-8 shrink-0 items-center justify-center rounded-full text-ink-tert hover:text-ink cursor-pointer"
                >
                  <Trash2 className="size-4" strokeWidth={1.9} />
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      {/* 2. Dòng thời gian dọc — Nhật ký kỷ niệm */}
      <section className="space-y-3 rounded-card border border-line bg-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-body font-bold text-ink">Dòng thời gian</h2>
          <button
            type="button"
            onClick={() => setShowAddMilestone((v) => !v)}
            className="min-h-9 rounded-full border border-line bg-surface-high px-3.5 text-caption font-semibold text-ink hover:border-line-strong cursor-pointer"
          >
            {showAddMilestone ? "Đóng" : "Ghi kỷ niệm"}
          </button>
        </div>

        {showAddMilestone ? (
          <form
            onSubmit={(e) => void handleAddMilestone(e)}
            className="space-y-2 rounded-2xl border border-line bg-canvas p-3"
          >
            <Input
              value={mTitle}
              onChange={(e) => setMTitle(e.target.value)}
              placeholder="Tên kỷ niệm (vd: Chuyến đi Đà Lạt)"
              maxLength={120}
              required
            />
            <Input
              type="date"
              value={mDate}
              onChange={(e) => setMDate(e.target.value)}
              required
            />
            <Input
              value={mDesc}
              onChange={(e) => setMDesc(e.target.value)}
              placeholder="Ghi chú ngắn (tùy chọn)"
              maxLength={300}
            />
            {milestoneError ? (
              <p className="text-caption text-danger">{milestoneError}</p>
            ) : null}
            <Button
              type="submit"
              fullWidth
              loading={savingMilestone}
              disabled={!mTitle.trim()}
            >
              Lưu vào nhật ký
            </Button>
          </form>
        ) : null}

        {milestones.length === 0 ? (
          <p className="text-body-sm text-ink-sec">
            Chưa có dòng nhật ký nào. Ghi lại mốc đầu tiên của hai đứa ở nút bên
            trên hoặc lưu trực tiếp từ ảnh Locket.
          </p>
        ) : (
          <div className="relative space-y-3.5 border-l border-line-strong pl-4">
            {milestones.map((m, idx) => (
              <div key={m.id} className="relative flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-1.5 -left-[21px] size-2.5 rounded-full",
                    idx === 0 ? "bg-primary" : "bg-secondary",
                  )}
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-body-sm font-semibold text-ink">
                    {m.title}
                  </p>
                  {m.description ? (
                    <p className="text-caption text-ink-sec">{m.description}</p>
                  ) : null}
                  <p className="text-caption text-ink-tert tabular-nums">
                    {formatIsoDateVi(m.eventDate)}
                  </p>
                </div>

                {m.signedCoverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={m.signedCoverUrl}
                    alt={m.title}
                    className="size-12 shrink-0 rounded-xl border border-line object-cover"
                  />
                ) : null}

                <button
                  type="button"
                  onClick={() => void onDeleteMilestone(m.id)}
                  aria-label="Xóa kỷ niệm"
                  className="flex size-8 shrink-0 items-center justify-center rounded-full text-ink-tert hover:text-ink cursor-pointer"
                >
                  <Trash2 className="size-4" strokeWidth={1.9} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
