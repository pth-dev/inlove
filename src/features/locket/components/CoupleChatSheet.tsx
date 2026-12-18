"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, type PanInfo } from "framer-motion";
import { CircleDot, MessageCircle, Send, X } from "lucide-react";
import { AppShell, TopBar } from "@/components/layout";
import { Avatar, EmptyState, IconButton, Input } from "@/components/ui";
import type {
  LocketMember,
  LocketPhotoItem,
  PhotoMessageItem,
} from "@/features/locket/types";
import { cn } from "@/lib/utils/cn";
import { formatRelativeTimeVi } from "@/lib/utils/time";

export interface CoupleChatSheetProps {
  currentUser: LocketMember;
  partner: LocketMember;
  photos: LocketPhotoItem[];
  messages: PhotoMessageItem[];
  serverNowMs: number;
  sending: boolean;
  onSendMessage: (content: string) => Promise<void>;
  onSelectPhoto: (photoIndex: number) => void;
  onClose: () => void;
}

export function CoupleChatSheet({
  currentUser,
  partner,
  photos,
  messages,
  serverNowMs,
  sending,
  onSendMessage,
  onSelectPhoto,
  onClose,
}: CoupleChatSheetProps) {
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);

  const photoIndexById = useMemo(() => {
    const map = new Map<string, { photo: LocketPhotoItem; index: number }>();
    photos.forEach((photo, index) => {
      map.set(photo.id, { photo, index });
    });
    return map;
  }, [photos]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSubmit = async () => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setText("");
    await onSendMessage(trimmed);
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    if (info.offset.y > 90 || info.velocity.y > 500) {
      onClose();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: "100%" }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: "100%" }}
      transition={{ type: "spring", stiffness: 340, damping: 34, mass: 0.9 }}
      className="fixed inset-0 z-40 h-dvh w-full overflow-hidden bg-bg"
    >
      <AppShell className="justify-between gap-2 px-3">
        <motion.div
          drag="y"
          dragConstraints={{ top: 0, bottom: 160 }}
          dragElastic={0.2}
          dragSnapToOrigin
          onDragEnd={handleDragEnd}
          className="shrink-0"
        >
          <div className="flex justify-center pt-1 pb-0.5 cursor-grab active:cursor-grabbing">
            <span className="h-1 w-10 rounded-full bg-text/25" />
          </div>
          <TopBar
            className="border-b border-border/60 py-1"
            left={
              <IconButton
                label="Đóng khung trò chuyện"
                onClick={onClose}
                icon={<X className="size-5" strokeWidth={2} />}
              />
            }
            center={
              <div className="flex items-center gap-2.5">
                <Avatar
                  src={partner.avatarUrl}
                  name={partner.displayName}
                  size="sm"
                  ring="love"
                />
                <div className="text-left">
                  <p className="text-body-sm font-bold leading-tight text-text">
                    {partner.displayName}
                  </p>
                  <p className="text-caption leading-tight text-text-muted">
                    Trò chuyện trực tiếp
                  </p>
                </div>
              </div>
            }
          />
        </motion.div>

        {/* Danh sách tin nhắn Realtime */}
        <div className="min-h-0 flex-1 overflow-y-auto py-2">
          {messages.length === 0 ? (
            <div className="flex h-full items-center justify-center">
              <EmptyState
                icon={<MessageCircle className="size-6" strokeWidth={2} />}
                title="Chưa có tin nhắn nào"
                description={`Trả lời một khoảnh khắc hoặc nhắn trực tiếp cho ${partner.displayName}.`}
              />
            </div>
          ) : (
            <div className="flex flex-col gap-3 px-1">
              {messages.map((msg) => {
                const mine = msg.userId === currentUser.id;
                const quoted = msg.photoId
                  ? photoIndexById.get(msg.photoId)
                  : undefined;
                const timeLabel = formatRelativeTimeVi(
                  msg.createdAt,
                  serverNowMs,
                );

                return (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex max-w-[84%] flex-col gap-1",
                      mine ? "self-end items-end" : "self-start items-start",
                    )}
                  >
                    {quoted ? (
                      <button
                        type="button"
                        onClick={() => onSelectPhoto(quoted.index)}
                        className="flex items-center gap-2 rounded-2xl border border-border bg-surface p-1.5 pr-3 text-left transition-colors hover:bg-surface-2 cursor-pointer"
                      >
                        <span className="relative size-11 shrink-0 overflow-hidden rounded-thumb bg-surface-2">
                          {quoted.photo.signedUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={quoted.photo.signedUrl}
                              alt={quoted.photo.caption ?? "Khoảnh khắc"}
                              className="size-full object-cover"
                            />
                          ) : null}
                          {quoted.photo.mediaType === "live_video" ? (
                            <span className="absolute right-0.5 bottom-0.5 flex size-4 items-center justify-center rounded-full bg-overlay text-love">
                              <CircleDot className="size-2.5" strokeWidth={2.5} />
                            </span>
                          ) : null}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[11px] font-semibold text-text-muted">
                            Trả lời khoảnh khắc
                          </span>
                          <span className="block max-w-[160px] truncate text-caption text-text">
                            {quoted.photo.caption ?? quoted.photo.senderName}
                          </span>
                        </span>
                      </button>
                    ) : null}

                    <div
                      className={cn(
                        "rounded-2xl px-3.5 py-2 text-body-sm leading-snug break-words",
                        mine
                          ? "rounded-br-md bg-accent text-accent-fg font-medium"
                          : "rounded-bl-md bg-surface-2 text-text",
                      )}
                    >
                      {msg.content}
                    </div>

                    <span className="px-1 text-[10px] text-text-subtle">
                      {timeLabel}
                    </span>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>
          )}
        </div>

        {/* Ô nhập tin nhắn trực tiếp */}
        <form
          className="shrink-0 pt-1"
          onSubmit={(e) => {
            e.preventDefault();
            void handleSubmit();
          }}
        >
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Nhắn cho ${partner.displayName}...`}
            disabled={sending}
            rightSlot={
              <button
                type="submit"
                aria-label="Gửi tin nhắn"
                disabled={sending || !text.trim()}
                className="flex size-9 items-center justify-center rounded-full bg-accent text-accent-fg transition-transform active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                <Send className="size-4" strokeWidth={2} />
              </button>
            }
          />
        </form>
      </AppShell>
    </motion.div>
  );
}
