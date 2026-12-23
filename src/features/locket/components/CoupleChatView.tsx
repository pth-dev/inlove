"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { MessageCircle, Send } from "lucide-react";
import { Avatar, EmptyState, Input } from "@/components/ui";
import type {
  LocketMember,
  LocketPhotoItem,
  PhotoMessageItem,
} from "@/features/locket/types";
import { formatRelativeTimeVi } from "@/lib/utils/time";

const QUICK_SIGNALS = [
  "Đang nhớ ấy",
  "Nhớ uống nước nhé",
  "Về tới nhà chưa?",
  "Muốn gặp một chút",
] as const;

export interface CoupleChatViewProps {
  currentUser: LocketMember;
  partner: LocketMember;
  partnerOnline?: boolean;
  photos: LocketPhotoItem[];
  messages: PhotoMessageItem[];
  serverNowMs: number;
  sending: boolean;
  onSendMessage: (content: string) => Promise<void>;
  onSelectPhoto: (photoIndex: number) => void;
}

export function CoupleChatView({
  currentUser,
  partner,
  partnerOnline = true,
  photos,
  messages,
  serverNowMs,
  sending,
  onSendMessage,
  onSelectPhoto,
}: CoupleChatViewProps) {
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setText("");
    await onSendMessage(trimmed);
  };

  return (
    <div className="flex h-full min-h-0 flex-col justify-between gap-2.5">
      {/* Header người trò chuyện */}
      <div className="flex shrink-0 items-center justify-between rounded-card border border-line bg-surface px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar
            src={partner.avatarUrl}
            name={partner.displayName}
            size="sm"
            online={partnerOnline}
          />
          <div className="min-w-0">
            <p className="truncate text-body-sm font-semibold text-ink">
              {partner.displayName}
            </p>
            <p className="text-caption text-ink-sec">
              {partnerOnline ? "Đang trực tuyến" : "Trò chuyện riêng tư"}
            </p>
          </div>
        </div>
        <span className="text-caption text-ink-tert tabular-nums">
          {messages.length} tin nhắn
        </span>
      </div>

      {/* Luồng tin nhắn */}
      <div className="no-scrollbar flex-1 space-y-2.5 overflow-y-auto px-0.5 py-1">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <EmptyState
              icon={<MessageCircle className="size-6" strokeWidth={1.9} />}
              title="Chưa có tin nhắn nào"
              description="Chạm nhanh một chip tín hiệu bên dưới hoặc gửi lời nhắn đầu tiên."
            />
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.userId === currentUser.id;
            const linked = msg.photoId
              ? photoIndexById.get(msg.photoId)
              : undefined;

            return (
              <div
                key={msg.id}
                className={
                  isMine
                    ? "ml-auto flex max-w-[82%] flex-col items-end gap-1"
                    : "flex max-w-[82%] flex-col items-start gap-1"
                }
              >
                <div
                  className={
                    isMine
                      ? "rounded-[22px] bg-primary px-3.5 py-2.5 text-body-sm text-primary-fg"
                      : "rounded-[22px] border border-line bg-surface px-3.5 py-2.5 text-body-sm text-ink"
                  }
                >
                  {linked ? (
                    <button
                      type="button"
                      onClick={() => onSelectPhoto(linked.index)}
                      className={
                        isMine
                          ? "mb-2 flex w-full items-center gap-2 rounded-2xl bg-primary-fg/15 p-1.5 text-left cursor-pointer"
                          : "mb-2 flex w-full items-center gap-2 rounded-2xl bg-surface-high p-1.5 text-left cursor-pointer"
                      }
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={linked.photo.signedUrl}
                        alt={linked.photo.caption ?? "Ảnh Locket"}
                        className="size-10 shrink-0 rounded-xl object-cover"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-caption font-semibold">
                          Ảnh Locket
                        </span>
                        <span className="block truncate text-caption opacity-80">
                          {linked.photo.caption ?? "Chạm để mở ảnh"}
                        </span>
                      </span>
                    </button>
                  ) : null}
                  <p className="leading-relaxed break-words">{msg.content}</p>
                </div>
                <span className="px-1.5 text-caption text-ink-tert tabular-nums">
                  {formatRelativeTimeVi(msg.createdAt, serverNowMs)}
                </span>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {/* Dải chip Tín hiệu nhanh + ô nhập tin nhắn */}
      <div className="shrink-0 space-y-2">
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
          {QUICK_SIGNALS.map((signal) => (
            <button
              key={signal}
              type="button"
              disabled={sending}
              onClick={() => void onSendMessage(signal)}
              className="min-h-9 shrink-0 rounded-full border border-line bg-surface-high px-3.5 text-caption font-medium text-ink-sec transition-colors hover:border-line-strong hover:text-ink active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {signal}
            </button>
          ))}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)}>
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Nhắn cho ${partner.displayName}...`}
            maxLength={500}
            rightSlot={
              <button
                type="submit"
                disabled={sending || !text.trim()}
                aria-label="Gửi tin nhắn"
                className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-fg transition-transform active:scale-95 disabled:opacity-45 cursor-pointer"
              >
                <Send className="size-4" strokeWidth={2} />
              </button>
            }
          />
        </form>
      </div>
    </div>
  );
}
