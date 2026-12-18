"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Send,
  Trash2,
} from "lucide-react";
import { AppShell, TopBar } from "@/components/layout";
import { Avatar, IconButton, Input, PhotoFrame } from "@/components/ui";
import {
  deletePhotoAction,
  sendMessageAction,
  sendReactionAction,
} from "@/features/locket/actions";
import { ReactionIcon } from "@/features/locket/components/ReactionIcon";
import { REACTIONS, type ReactionKey } from "@/features/locket/lib/reactions";
import type {
  LocketMember,
  LocketPhotoDetail,
  PhotoMessageItem,
} from "@/features/locket/types";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";
import { formatRelativeTimeVi } from "@/lib/utils/time";

const RAIN_OFFSETS = [12, 28, 46, 63, 79, 22, 54, 71];

interface RainParticle {
  id: number;
  reaction: ReactionKey;
  leftPercent: number;
  delay: number;
}

export interface PhotoViewerClientProps {
  coupleId: string;
  serverNowIso: string;
  currentUser: LocketMember;
  partner: LocketMember;
  detail: LocketPhotoDetail;
  prevPhotoId: string | null;
  nextPhotoId: string | null;
}

export function PhotoViewerClient({
  coupleId,
  serverNowIso,
  currentUser,
  partner,
  detail,
  prevPhotoId,
  nextPhotoId,
}: PhotoViewerClientProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [messages, setMessages] = useState<PhotoMessageItem[]>(detail.messages);
  const [showMessages, setShowMessages] = useState(detail.messages.length > 0);
  const [reply, setReply] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);
  const [particles, setParticles] = useState<RainParticle[]>([]);
  const [deleting, startDelete] = useTransition();

  const { photo } = detail;
  const isOwner = photo.senderId === currentUser.id;

  const spawnRain = useCallback(
    (key: ReactionKey) => {
      if (prefersReducedMotion) return;
      const baseId = Date.now() + Math.floor(Math.random() * 1000);
      const batch: RainParticle[] = RAIN_OFFSETS.map((leftPercent, idx) => ({
        id: baseId + idx,
        reaction: key,
        leftPercent,
        delay: idx * 0.06,
      }));
      setParticles((prev) => [...prev, ...batch]);
      window.setTimeout(() => {
        setParticles((prev) =>
          prev.filter((p) => !batch.some((b) => b.id === p.id)),
        );
      }, 1500);
    },
    [prefersReducedMotion],
  );

  // Realtime lắng nghe reaction & tin nhắn trên ảnh hiện tại
  useEffect(() => {
    let active = true;
    try {
      const supabase = createClient();
      const channel = supabase
        .channel(`photo-live-${photo.id}`)
        .on("broadcast", { event: "reaction" }, ({ payload }) => {
          if (!active) return;
          const p = payload as { reactionKey?: ReactionKey; userId?: string };
          if (p?.reactionKey && p.userId !== currentUser.id) {
            spawnRain(p.reactionKey);
          }
        })
        .on("broadcast", { event: "message" }, ({ payload }) => {
          if (!active) return;
          const p = payload as PhotoMessageItem | undefined;
          if (!p?.id || p.userId === currentUser.id) return;
          setMessages((prev) =>
            prev.some((m) => m.id === p.id) ? prev : [...prev, p],
          );
          setShowMessages(true);
        })
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `photo_id=eq.${photo.id}`,
          },
          (payload) => {
            if (!active) return;
            const row = payload.new as {
              id: string;
              photo_id: string;
              user_id: string;
              content: string;
              created_at: string;
            };
            const senderName =
              row.user_id === currentUser.id
                ? currentUser.displayName
                : partner.displayName;
            setMessages((prev) =>
              prev.some((m) => m.id === row.id)
                ? prev
                : [
                    ...prev,
                    {
                      id: row.id,
                      coupleId,
                      photoId: row.photo_id,
                      userId: row.user_id,
                      senderName,
                      content: row.content,
                      createdAt: row.created_at,
                    },
                  ],
            );
            setShowMessages(true);
          },
        )
        .subscribe();

      return () => {
        active = false;
        void supabase.removeChannel(channel);
      };
    } catch {
      return undefined;
    }
  }, [coupleId, photo.id, currentUser, partner, spawnRain]);

  const handleReact = async (key: ReactionKey) => {
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(10);
    }
    spawnRain(key);

    void sendReactionAction({ photoId: photo.id, reactionKey: key });

    try {
      const supabase = createClient();
      const ch = supabase.channel(`photo-live-${photo.id}`);
      await new Promise<void>((resolve) => {
        const timeout = window.setTimeout(resolve, 300);
        ch.subscribe((status) => {
          if (status === "SUBSCRIBED") {
            void ch
              .send({
                type: "broadcast",
                event: "reaction",
                payload: { reactionKey: key, userId: currentUser.id },
              })
              .finally(() => {
                window.clearTimeout(timeout);
                resolve();
              });
          }
        });
      });
      await supabase.removeChannel(ch);
    } catch {
      // Đã lưu DB
    }
  };

  const handleSendReply = async () => {
    const text = reply.trim();
    if (!text || sendingMsg) return;
    setSendingMsg(true);
    setReply("");

    const res = await sendMessageAction({ photoId: photo.id, content: text });
    setSendingMsg(false);

    if (res.id) {
      const msg: PhotoMessageItem = {
        id: res.id,
        coupleId,
        photoId: photo.id,
        userId: currentUser.id,
        senderName: currentUser.displayName,
        content: text,
        createdAt: res.createdAt ?? new Date().toISOString(),
      };
      setMessages((prev) =>
        prev.some((m) => m.id === msg.id) ? prev : [...prev, msg],
      );
      setShowMessages(true);

      try {
        const supabase = createClient();
        const ch = supabase.channel(`photo-live-${photo.id}`);
        await new Promise<void>((resolve) => {
          const timeout = window.setTimeout(resolve, 300);
          ch.subscribe((status) => {
            if (status === "SUBSCRIBED") {
              void ch
                .send({
                  type: "broadcast",
                  event: "message",
                  payload: msg,
                })
                .finally(() => {
                  window.clearTimeout(timeout);
                  resolve();
                });
            }
          });
        });
        await supabase.removeChannel(ch);
      } catch {
        // Đã có postgres_changes
      }
    }
  };

  const handleDelete = () => {
    startDelete(async () => {
      const res = await deletePhotoAction(photo.id);
      if (res.ok) {
        router.replace("/history");
        router.refresh();
      }
    });
  };

  const relativeTime = formatRelativeTimeVi(
    photo.createdAt,
    Date.parse(serverNowIso),
  );

  return (
    <div
      className="fixed inset-0 h-dvh w-full overflow-hidden bg-bg"
      data-couple-id={coupleId}
    >
      {/* Mưa icon reaction SVG */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      >
        <AnimatePresence>
          {particles.map((particle) => (
            <motion.div
              key={particle.id}
              initial={{ opacity: 0, y: "85vh", scale: 0.6 }}
              animate={{ opacity: [0, 1, 1, 0], y: "18vh", scale: 1.25 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 1.25,
                delay: particle.delay,
                ease: "easeOut",
              }}
              style={{ left: `${particle.leftPercent}%` }}
              className="absolute"
            >
              <ReactionIcon
                reactionKey={particle.reaction}
                className="size-10 drop-shadow-md"
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AppShell className="justify-between gap-2">
        <TopBar
          className="shrink-0 py-1"
          left={
            <Link href="/history" aria-label="Quay lại lịch sử">
              <IconButton
                label="Quay lại lịch sử"
                icon={<ChevronLeft className="size-6" strokeWidth={2} />}
              />
            </Link>
          }
          center={
            <div className="flex items-center gap-2.5">
              <Avatar
                src={photo.senderAvatar}
                name={photo.senderName}
                size="sm"
                ring="love"
              />
              <div className="text-left">
                <p className="text-body-sm font-bold leading-tight text-text">
                  {photo.senderName}
                </p>
                <p className="text-caption leading-tight text-text-muted">
                  {relativeTime || "Khoảnh khắc"}
                </p>
              </div>
            </div>
          }
          right={
            <div className="flex items-center gap-1.5">
              <IconButton
                label={showMessages ? "Ẩn tin nhắn" : "Hiện tin nhắn"}
                variant={showMessages && messages.length > 0 ? "love" : "surface"}
                onClick={() => setShowMessages((v) => !v)}
                icon={<MessageCircle className="size-5" strokeWidth={2} />}
              />
              {isOwner ? (
                <IconButton
                  label="Xóa ảnh"
                  disabled={deleting}
                  onClick={handleDelete}
                  icon={<Trash2 className="size-5 text-danger" strokeWidth={2} />}
                />
              ) : null}
            </div>
          }
        />

        {/* Khung ảnh + nút chuyển ảnh trước/sau + tin nhắn nổi */}
        <div className="relative flex min-h-0 flex-1 items-center justify-center py-1">
          <PhotoFrame
            src={photo.signedUrl}
            alt={photo.caption ?? `Ảnh từ ${photo.senderName}`}
            caption={photo.caption}
          >
            {prevPhotoId ? (
              <Link
                href={`/photo/${prevPhotoId}`}
                aria-label="Ảnh mới hơn"
                className="absolute top-1/2 left-2.5 -translate-y-1/2"
              >
                <IconButton
                  label="Ảnh mới hơn"
                  variant="overlay"
                  icon={<ChevronLeft className="size-5" strokeWidth={2} />}
                />
              </Link>
            ) : null}

            {nextPhotoId ? (
              <Link
                href={`/photo/${nextPhotoId}`}
                aria-label="Ảnh cũ hơn"
                className="absolute top-1/2 right-2.5 -translate-y-1/2"
              >
                <IconButton
                  label="Ảnh cũ hơn"
                  variant="overlay"
                  icon={<ChevronRight className="size-5" strokeWidth={2} />}
                />
              </Link>
            ) : null}

            {showMessages && messages.length > 0 ? (
              <div className="absolute inset-x-3 top-3 flex max-h-32 flex-col gap-1.5 overflow-y-auto">
                {messages.slice(-4).map((msg) => {
                  const mine = msg.userId === currentUser.id;
                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "max-w-[82%] rounded-2xl px-3 py-1.5 text-caption font-medium backdrop-blur-md",
                        mine
                          ? "self-end bg-accent/90 text-accent-fg"
                          : "self-start bg-overlay text-text",
                      )}
                    >
                      {msg.content}
                    </div>
                  );
                })}
              </div>
            ) : null}
          </PhotoFrame>
        </div>

        {/* Thanh 5 icon reaction + ô nhắn tin trả lời */}
        <div className="flex shrink-0 flex-col gap-2.5">
          <div
            role="group"
            aria-label="Thả cảm xúc"
            className="flex items-center justify-between rounded-full border border-border bg-surface px-2 py-1"
          >
            {REACTIONS.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-label={item.label}
                onClick={() => void handleReact(item.key)}
                className="flex size-11 touch-manipulation items-center justify-center rounded-full transition-transform hover:bg-surface-2 active:scale-125 cursor-pointer"
              >
                <ReactionIcon reactionKey={item.key} className="size-7" />
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSendReply();
            }}
          >
            <Input
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder={`Trả lời ${photo.senderName}...`}
              disabled={sendingMsg}
              rightSlot={
                <button
                  type="submit"
                  aria-label="Gửi tin nhắn"
                  disabled={sendingMsg || !reply.trim()}
                  className="flex size-9 touch-manipulation items-center justify-center rounded-full bg-accent text-accent-fg transition-transform active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="size-4" strokeWidth={2} />
                </button>
              }
            />
          </form>
        </div>
      </AppShell>
    </div>
  );
}
