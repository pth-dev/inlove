"use client";

import { useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Send,
  SmilePlus,
  Trash2,
} from "lucide-react";
import {
  Avatar,
  EmptyState,
  IconButton,
  Input,
  SegmentedControl,
  Thumbnail,
} from "@/components/ui";
import { AppleEmojiPickerSheet } from "@/features/locket/components/AppleEmojiPickerSheet";
import { ReactionIcon } from "@/features/locket/components/ReactionIcon";
import type { ReactionKey } from "@/features/locket/lib/reactions";
import type { LocketPhotoItem } from "@/features/locket/types";
import { formatRelativeTimeVi } from "@/lib/utils/time";

const RAIN_PRESETS = [
  { left: 14, sway: -16, rotate: -14, size: 34, duration: 1.3 },
  { left: 28, sway: 20, rotate: 12, size: 40, duration: 1.45 },
  { left: 45, sway: -12, rotate: -10, size: 36, duration: 1.25 },
  { left: 62, sway: 18, rotate: 15, size: 42, duration: 1.4 },
  { left: 78, sway: -18, rotate: -12, size: 34, duration: 1.35 },
] as const;

interface RainParticle {
  id: number;
  reaction: ReactionKey;
  leftPercent: number;
  sway: number;
  rotate: number;
  size: number;
  duration: number;
  delay: number;
}

export interface MomentsScreenProps {
  photos: LocketPhotoItem[];
  activePhotoIndex: number;
  currentUserId: string;
  serverNowMs: number;
  quickReactions: string[];
  sendingMessage: boolean;
  onSelectPhotoIndex: (idx: number) => void;
  onSendReaction: (photoId: string, key: ReactionKey) => Promise<void>;
  onSendReply: (photoId: string, content: string) => Promise<void>;
  onDeletePhoto: (photoId: string) => Promise<void>;
  onSaveAsMilestone: (photo: LocketPhotoItem) => void;
  onOpenCamera: () => void;
}

export function MomentsScreen({
  photos,
  activePhotoIndex,
  currentUserId,
  serverNowMs,
  quickReactions,
  sendingMessage,
  onSelectPhotoIndex,
  onSendReaction,
  onSendReply,
  onDeletePhoto,
  onSaveAsMilestone,
  onOpenCamera,
}: MomentsScreenProps) {
  const prefersReducedMotion = useReducedMotion();
  const [viewMode, setViewMode] = useState<"card" | "grid">("card");
  const [replyText, setReplyText] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [particles, setParticles] = useState<RainParticle[]>([]);
  const particleSeqRef = useRef(0);

  const safeIndex =
    photos.length > 0 ? Math.min(activePhotoIndex, photos.length - 1) : 0;
  const currentPhoto = photos[safeIndex] ?? null;

  const spawnRain = (key: ReactionKey) => {
    if (prefersReducedMotion) return;
    particleSeqRef.current += RAIN_PRESETS.length;
    const baseId = particleSeqRef.current;
    const batch: RainParticle[] = RAIN_PRESETS.map((p, idx) => ({
      id: baseId + idx,
      reaction: key,
      leftPercent: p.left,
      sway: p.sway,
      rotate: p.rotate,
      size: p.size,
      duration: p.duration,
      delay: idx * 0.05,
    }));
    setParticles((prev) => [...prev, ...batch]);
    window.setTimeout(() => {
      setParticles((prev) =>
        prev.filter((item) => !batch.some((b) => b.id === item.id)),
      );
    }, 1700);
  };

  const handleReact = async (key: ReactionKey) => {
    if (!currentPhoto) return;
    spawnRain(key);
    await onSendReaction(currentPhoto.id, key);
  };

  const handleReplySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPhoto) return;
    const trimmed = replyText.trim();
    if (!trimmed || sendingMessage) return;
    setReplyText("");
    await onSendReply(currentPhoto.id, trimmed);
  };

  return (
    <div className="relative flex h-full min-h-0 flex-col justify-between gap-2.5">
      {/* Hiệu ứng mưa Apple Emoji PNG */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      >
        <AnimatePresence>
          {particles.map((p) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: "82vh", x: 0, scale: 0.65 }}
              animate={{
                opacity: [0, 1, 1, 0],
                y: "18vh",
                x: p.sway,
                rotate: p.rotate,
                scale: 1.1,
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: p.duration,
                delay: p.delay,
                ease: "easeOut",
              }}
              style={{ left: `${p.leftPercent}%` }}
              className="absolute"
            >
              <ReactionIcon
                reactionKey={p.reaction}
                className="size-10"
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Thanh tiêu đề + Chuyển Thẻ / Lưới 3 cột */}
      <div className="flex shrink-0 items-center justify-between gap-2">
        <h1 className="text-title font-bold text-ink">Khoảnh khắc</h1>
        <SegmentedControl
          value={viewMode}
          onChange={setViewMode}
          options={[
            { value: "card", label: "Thẻ" },
            { value: "grid", label: "Lưới" },
          ]}
        />
      </div>

      {photos.length === 0 ? (
        <div className="flex flex-1 items-center justify-center">
          <EmptyState
            icon={<Bookmark className="size-6" strokeWidth={1.9} />}
            title="Chưa có khoảnh khắc nào"
            description="Chụp bức ảnh đầu tiên để bắt đầu lưu giữ kỷ niệm của hai đứa."
            action={
              <button
                type="button"
                onClick={onOpenCamera}
                className="min-h-11 rounded-full bg-primary px-5 text-body-sm font-semibold text-primary-fg cursor-pointer"
              >
                Mở Camera
              </button>
            }
          />
        </div>
      ) : viewMode === "grid" ? (
        <div className="no-scrollbar flex-1 overflow-y-auto pb-2">
          <p className="mb-2 text-caption font-medium text-ink-sec tabular-nums">
            {photos.length} khoảnh khắc gần đây
          </p>
          <div className="grid grid-cols-3 gap-2">
            {photos.map((item, idx) => (
              <Thumbnail
                key={item.id}
                src={item.signedUrl}
                alt={item.caption ?? `Ảnh từ ${item.senderName}`}
                hasReaction={item.hasReaction}
                onClick={() => {
                  onSelectPhotoIndex(idx);
                  setViewMode("card");
                }}
              />
            ))}
          </div>
        </div>
      ) : currentPhoto ? (
        <div className="flex min-h-0 flex-1 flex-col justify-between gap-2.5">
          {/* Header người gửi + điều hướng ảnh trước / sau */}
          <div className="flex shrink-0 items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <Avatar
                src={currentPhoto.senderAvatar}
                name={currentPhoto.senderName}
                size="sm"
              />
              <div className="min-w-0">
                <p className="truncate text-body-sm font-semibold text-ink">
                  {currentPhoto.senderName}
                </p>
                <p className="text-caption text-ink-tert tabular-nums">
                  {formatRelativeTimeVi(currentPhoto.createdAt, serverNowMs)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <IconButton
                label="Ảnh mới hơn"
                variant="ghost"
                disabled={safeIndex <= 0}
                onClick={() => onSelectPhotoIndex(Math.max(0, safeIndex - 1))}
                icon={<ChevronLeft className="size-5" strokeWidth={2} />}
              />
              <span className="text-caption font-medium text-ink-tert tabular-nums">
                {safeIndex + 1}/{photos.length}
              </span>
              <IconButton
                label="Ảnh cũ hơn"
                variant="ghost"
                disabled={safeIndex >= photos.length - 1}
                onClick={() =>
                  onSelectPhotoIndex(Math.min(photos.length - 1, safeIndex + 1))
                }
                icon={<ChevronRight className="size-5" strokeWidth={2} />}
              />
            </div>
          </div>

          {/* Khung ảnh 1:1 bo góc 38px */}
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <div className="relative aspect-square w-full max-w-[min(100%,44dvh)] overflow-hidden rounded-frame border border-line bg-surface">
              {currentPhoto.mediaType === "live_video" &&
              currentPhoto.signedVideoUrl ? (
                <video
                  src={currentPhoto.signedVideoUrl}
                  poster={currentPhoto.signedUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  suppressHydrationWarning
                  className="size-full object-cover"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={currentPhoto.signedUrl}
                  alt={currentPhoto.caption ?? "Khoảnh khắc Inlove"}
                  className="size-full object-cover"
                />
              )}

              {/* Nút lưu kỷ niệm / xóa ở góc trên phải */}
              <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
                <IconButton
                  label="Lưu vào nhật ký kỷ niệm"
                  variant="overlay"
                  onClick={() => onSaveAsMilestone(currentPhoto)}
                  icon={<Bookmark className="size-4" strokeWidth={2} />}
                />
                {currentPhoto.senderId === currentUserId ? (
                  <IconButton
                    label="Xóa ảnh này"
                    variant="overlay"
                    onClick={() => void onDeletePhoto(currentPhoto.id)}
                    icon={<Trash2 className="size-4" strokeWidth={2} />}
                  />
                ) : null}
              </div>

              {currentPhoto.caption ? (
                <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center">
                  <span className="max-w-full truncate rounded-full bg-overlay px-4 py-1.5 text-body-sm font-medium text-primary-fg backdrop-blur-md">
                    {currentPhoto.caption}
                  </span>
                </div>
              ) : null}
            </div>
          </div>

          {/* Thanh cảm xúc nhanh (Apple PNG) + Ô trả lời trực tiếp */}
          <div className="flex shrink-0 flex-col gap-2">
            <div className="flex items-center justify-between rounded-full border border-line bg-surface px-2 py-1">
              <div className="flex items-center gap-0.5">
                {quickReactions.map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-label={`Thả cảm xúc ${key}`}
                    onClick={() => void handleReact(key)}
                    className="flex size-10 touch-manipulation items-center justify-center rounded-full transition-transform hover:bg-surface-high active:scale-125 cursor-pointer"
                  >
                    <ReactionIcon reactionKey={key} className="size-6" />
                  </button>
                ))}
              </div>
              <IconButton
                label="Chọn thêm biểu tượng cảm xúc"
                variant="ghost"
                onClick={() => setShowEmojiPicker(true)}
                icon={<SmilePlus className="size-5" strokeWidth={1.9} />}
              />
            </div>

            <form onSubmit={(e) => void handleReplySubmit(e)}>
              <Input
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Trả lời ${currentPhoto.senderName}...`}
                rightSlot={
                  <button
                    type="submit"
                    disabled={sendingMessage || !replyText.trim()}
                    aria-label="Gửi trả lời"
                    className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-fg transition-transform active:scale-95 disabled:opacity-45 cursor-pointer"
                  >
                    <Send className="size-4" strokeWidth={2} />
                  </button>
                }
              />
            </form>
          </div>
        </div>
      ) : null}

      {showEmojiPicker ? (
        <AppleEmojiPickerSheet
          onClose={() => setShowEmojiPicker(false)}
          onSelect={(key) => {
            setShowEmojiPicker(false);
            void handleReact(key);
          }}
        />
      ) : null}
    </div>
  );
}
