"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Heart, Moon, Sun } from "lucide-react";
import {
  AppShell,
  BottomNav,
  TopBar,
  useTheme,
  type AppScreenId,
} from "@/components/layout";
import { Avatar, Button, Input, Pill } from "@/components/ui";
import {
  createPhotoRecordAction,
  deletePhotoAction,
  getSignedPhotoUrlAction,
  sendMessageAction,
  sendReactionAction,
} from "@/features/locket/actions";
import { CoupleChatView } from "@/features/locket/components/CoupleChatView";
import {
  LocketCameraView,
  type CameraMediaDraft,
} from "@/features/locket/components/LocketCameraView";
import { MomentsScreen } from "@/features/locket/components/MomentsScreen";
import {
  DEFAULT_QUICK_REACTIONS,
  loadRecentReactions,
  mergeRecentReactions,
  normalizeReactionKey,
  saveRecentReactions,
  type ReactionKey,
} from "@/features/locket/lib/reactions";
import type {
  LocketPhotoItem,
  PhotoMediaType,
  PhotoMessageItem,
} from "@/features/locket/types";
import { InLoveCounterScreen } from "@/features/love/components/InLoveCounterScreen";
import type {
  LoveMemberProfile,
  LoveMilestoneView,
} from "@/features/love/components/LoveHubSheet";
import { calculateLoveDuration } from "@/features/love/lib/love-math";
import {
  createBucketItemAction,
  createMilestoneAction,
  deleteBucketItemAction,
  deleteMilestoneAction,
  toggleBucketItemAction,
} from "@/features/memories/actions";
import { JournalBucketScreen } from "@/features/memories/components/JournalBucketScreen";
import type { BucketItem } from "@/features/memories/types";
import { CoupleSpaceScreen } from "@/features/settings/components/CoupleSpaceScreen";
import { createClient } from "@/lib/supabase/client";

function createClientFileId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface LocketFeedWorkspaceProps {
  coupleId: string;
  loveStartDate: string;
  pairingCode: string;
  serverNowIso: string;
  currentUser: LoveMemberProfile;
  partner: LoveMemberProfile;
  initialPhotos: LocketPhotoItem[];
  initialChatMessages: PhotoMessageItem[];
  initialMilestones: LoveMilestoneView[];
  initialBucketItems: BucketItem[];
}

export function LocketFeedWorkspace({
  coupleId,
  loveStartDate: initialLoveStartDate,
  pairingCode,
  serverNowIso,
  currentUser: initialCurrentUser,
  partner: initialPartner,
  initialPhotos,
  initialChatMessages,
  initialMilestones,
  initialBucketItems,
}: LocketFeedWorkspaceProps) {
  const { theme, toggleTheme } = useTheme();
  const activeScreenRef = useRef<AppScreenId>("camera");

  const [activeScreen, setActiveScreen] = useState<AppScreenId>("camera");
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  const [photos, setPhotos] = useState<LocketPhotoItem[]>(initialPhotos);
  const [chatMessages, setChatMessages] =
    useState<PhotoMessageItem[]>(initialChatMessages);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [loveStartDate, setLoveStartDate] = useState(initialLoveStartDate);
  const [currentUser, setCurrentUser] =
    useState<LoveMemberProfile>(initialCurrentUser);
  const [partner, setPartner] = useState<LoveMemberProfile>(initialPartner);
  const [partnerOnline, setPartnerOnline] = useState(false);
  const [milestones, setMilestones] =
    useState<LoveMilestoneView[]>(initialMilestones);
  const [bucketItems, setBucketItems] =
    useState<BucketItem[]>(initialBucketItems);

  const [quickReactions, setQuickReactions] = useState<string[]>([
    ...DEFAULT_QUICK_REACTIONS,
  ]);
  const [sendingPhoto, setSendingPhoto] = useState(false);
  const [sentNotice, setSentNotice] = useState(false);
  const [cameraErrorMsg, setCameraErrorMsg] = useState<string | null>(null);
  const [sendingMessage, setSendingMessage] = useState(false);

  const [saveMemoryPhoto, setSaveMemoryPhoto] =
    useState<LocketPhotoItem | null>(null);
  const [saveMemoryTitle, setSaveMemoryTitle] = useState("");
  const [savingMemory, setSavingMemory] = useState(false);

  const channelRef = useRef<ReturnType<
    ReturnType<typeof createClient>["channel"]
  > | null>(null);

  const handleSelectScreen = useCallback((next: AppScreenId) => {
    activeScreenRef.current = next;
    setActiveScreen(next);
    if (next === "chat") {
      setUnreadChatCount(0);
    }
  }, []);

  // Nạp reaction gần đây & kiểm tra query param từ thông báo Push (?tab=moments|chat&photo=id)
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      setQuickReactions(loadRecentReactions());

      if (typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      const tab = params.get("tab");
      const photoId = params.get("photo");

      if (
        tab === "moments" ||
        tab === "chat" ||
        tab === "inlove" ||
        tab === "journal" ||
        tab === "space"
      ) {
        handleSelectScreen(tab);
        if (photoId) {
          const idx = initialPhotos.findIndex((p) => p.id === photoId);
          if (idx >= 0) setActivePhotoIndex(idx);
        }
        window.history.replaceState({}, "", "/");
      }
    });
    return () => {
      active = false;
    };
  }, [handleSelectScreen, initialPhotos]);

  const serverNowMs = useMemo(() => Date.parse(serverNowIso), [serverNowIso]);
  const loveDays = useMemo(
    () =>
      calculateLoveDuration(
        new Date(`${loveStartDate}T00:00:00`),
        new Date(serverNowIso),
      ).totalDays,
    [loveStartDate, serverNowIso],
  );

  const latestPhoto = photos[0] ?? null;

  // 1 kênh Realtime duy nhất cho toàn bộ couple (kèm Presence online)
  useEffect(() => {
    let active = true;
    try {
      const supabase = createClient();
      const channel = supabase
        .channel(`couple-locket-${coupleId}`, {
          config: { presence: { key: currentUser.id } },
        })
        .on("presence", { event: "sync" }, () => {
          if (!active) return;
          const state = channel.presenceState();
          setPartnerOnline(Boolean(state[partner.id]?.length));
        })
        .on("broadcast", { event: "new_photo" }, async ({ payload }) => {
          if (!active) return;
          const p = payload as {
            id?: string;
            senderId?: string;
            senderName?: string;
            senderAvatar?: string | null;
            imagePath?: string;
            mediaType?: PhotoMediaType;
            videoPath?: string | null;
            caption?: string | null;
            createdAt?: string;
          };
          if (!p?.id || !p.imagePath) return;

          const res = await getSignedPhotoUrlAction(
            p.imagePath,
            p.videoPath ?? null,
          );
          if (!active || !res.signedUrl) return;

          const incoming: LocketPhotoItem = {
            id: p.id,
            coupleId,
            senderId: p.senderId ?? partner.id,
            senderName: p.senderName ?? partner.displayName,
            senderAvatar: p.senderAvatar ?? partner.avatarUrl,
            imagePath: p.imagePath,
            signedUrl: res.signedUrl,
            mediaType:
              p.mediaType === "live_video" && p.videoPath
                ? "live_video"
                : "image",
            videoPath: p.videoPath ?? null,
            signedVideoUrl: res.signedVideoUrl ?? null,
            caption: p.caption ?? null,
            createdAt: p.createdAt ?? new Date().toISOString(),
            hasReaction: false,
            recentReactions: [],
          };

          setPhotos((prev) =>
            prev.some((item) => item.id === incoming.id)
              ? prev
              : [incoming, ...prev],
          );
        })
        .on("broadcast", { event: "reaction" }, ({ payload }) => {
          if (!active) return;
          const p = payload as {
            photoId?: string;
            reactionKey?: ReactionKey;
          };
          if (p?.photoId && p.reactionKey) {
            const normKey = normalizeReactionKey(p.reactionKey);
            setPhotos((prev) =>
              prev.map((item) => {
                if (item.id !== p.photoId) return item;
                const nextList = [
                  normKey,
                  ...item.recentReactions.filter(
                    (k) => normalizeReactionKey(k) !== normKey,
                  ),
                ].slice(0, 5);
                return {
                  ...item,
                  hasReaction: true,
                  recentReactions: nextList,
                };
              }),
            );
          }
        })
        .on("broadcast", { event: "message" }, ({ payload }) => {
          if (!active) return;
          const msg = payload as PhotoMessageItem | undefined;
          if (!msg?.id) return;
          setChatMessages((prev) =>
            prev.some((m) => m.id === msg.id) ? prev : [...prev, msg],
          );
          if (msg.userId !== currentUser.id && activeScreenRef.current !== "chat") {
            setUnreadChatCount((c) => c + 1);
          }
        })
        .on("broadcast", { event: "delete_photo" }, ({ payload }) => {
          if (!active) return;
          const p = payload as { photoId?: string };
          if (!p?.photoId) return;
          setPhotos((prev) => prev.filter((item) => item.id !== p.photoId));
        })
        .on("broadcast", { event: "love_date_updated" }, ({ payload }) => {
          if (!active) return;
          const p = payload as { loveStartDate?: string };
          if (p?.loveStartDate) setLoveStartDate(p.loveStartDate);
        })
        .on("broadcast", { event: "profile_updated" }, ({ payload }) => {
          if (!active) return;
          const p = payload as {
            userId?: string;
            nickname?: string | null;
            birthday?: string | null;
          };
          if (p?.userId === partner.id) {
            setPartner((prev) => ({
              ...prev,
              nickname: p.nickname ?? prev.nickname,
              displayName: p.nickname || prev.displayName,
              birthday: p.birthday !== undefined ? p.birthday : prev.birthday,
            }));
          }
        })
        .on("broadcast", { event: "milestone_added" }, ({ payload }) => {
          if (!active) return;
          const item = payload as LoveMilestoneView | undefined;
          if (!item?.id) return;
          setMilestones((prev) =>
            prev.some((m) => m.id === item.id) ? prev : [item, ...prev],
          );
        })
        .on("broadcast", { event: "milestone_deleted" }, ({ payload }) => {
          if (!active) return;
          const p = payload as { id?: string };
          if (!p?.id) return;
          setMilestones((prev) => prev.filter((m) => m.id !== p.id));
        })
        .on("broadcast", { event: "bucket_added" }, ({ payload }) => {
          if (!active) return;
          const item = payload as BucketItem | undefined;
          if (!item?.id) return;
          setBucketItems((prev) =>
            prev.some((b) => b.id === item.id) ? prev : [item, ...prev],
          );
        })
        .on("broadcast", { event: "bucket_toggled" }, ({ payload }) => {
          if (!active) return;
          const item = payload as BucketItem | undefined;
          if (!item?.id) return;
          setBucketItems((prev) =>
            prev.map((b) => (b.id === item.id ? item : b)),
          );
        })
        .on("broadcast", { event: "bucket_deleted" }, ({ payload }) => {
          if (!active) return;
          const p = payload as { id?: string };
          if (!p?.id) return;
          setBucketItems((prev) => prev.filter((b) => b.id !== p.id));
        })
        .subscribe(async (status) => {
          if (status === "SUBSCRIBED") {
            await channel.track({ online_at: new Date().toISOString() });
          }
        });

      channelRef.current = channel;

      return () => {
        active = false;
        channelRef.current = null;
        void supabase.removeChannel(channel);
      };
    } catch {
      return undefined;
    }
  }, [coupleId, currentUser.id, partner.id, partner.displayName, partner.avatarUrl]);

  const broadcastEvent = useCallback(
    async (event: string, payload: Record<string, unknown>) => {
      try {
        await channelRef.current?.send({
          type: "broadcast",
          event,
          payload,
        });
      } catch {
        // Không chặn luồng chính nếu realtime tạm mất kết nối
      }
    },
    [],
  );

  const handleSendDraft = async (
    draft: CameraMediaDraft,
    caption: string,
  ): Promise<boolean> => {
    setSendingPhoto(true);
    setCameraErrorMsg(null);

    try {
      const supabase = createClient();
      const fileId = createClientFileId();

      let imagePath = "";
      let videoPath: string | null = null;
      let mediaType: PhotoMediaType = "image";

      if (draft.kind === "image") {
        imagePath = `${coupleId}/${fileId}.${draft.image.extension}`;
        const { error: uploadErr } = await supabase.storage
          .from("photos")
          .upload(imagePath, draft.image.blob, {
            contentType: draft.image.contentType,
            upsert: false,
          });
        if (uploadErr) {
          setCameraErrorMsg(uploadErr.message);
          return false;
        }
      } else {
        mediaType = "live_video";
        imagePath = `${coupleId}/${fileId}-poster.${draft.live.poster.extension}`;
        videoPath = `${coupleId}/${fileId}.${draft.live.videoExtension}`;

        const [posterRes, videoRes] = await Promise.all([
          supabase.storage
            .from("photos")
            .upload(imagePath, draft.live.poster.blob, {
              contentType: draft.live.poster.contentType,
              upsert: false,
            }),
          supabase.storage
            .from("photos")
            .upload(videoPath, draft.live.videoBlob, {
              contentType: draft.live.videoContentType,
              upsert: false,
            }),
        ]);

        if (posterRes.error || videoRes.error) {
          setCameraErrorMsg(
            posterRes.error?.message ??
              videoRes.error?.message ??
              "Không tải lên được Live Video.",
          );
          return false;
        }
      }

      const recordRes = await createPhotoRecordAction({
        imagePath,
        mediaType,
        videoPath,
        caption: caption || null,
      });

      if (recordRes.error || !recordRes.photoId || !recordRes.signedUrl) {
        setCameraErrorMsg(recordRes.error ?? "Không lưu được khoảnh khắc.");
        return false;
      }

      const newPhoto: LocketPhotoItem = {
        id: recordRes.photoId,
        coupleId,
        senderId: currentUser.id,
        senderName: currentUser.displayName,
        senderAvatar: currentUser.avatarUrl,
        imagePath,
        signedUrl: recordRes.signedUrl,
        mediaType,
        videoPath,
        signedVideoUrl: recordRes.signedVideoUrl ?? null,
        caption: caption || null,
        createdAt: recordRes.createdAt ?? new Date().toISOString(),
        hasReaction: false,
        recentReactions: [],
      };

      setPhotos((prev) => [newPhoto, ...prev]);
      setActivePhotoIndex(0);
      setSentNotice(true);
      window.setTimeout(() => setSentNotice(false), 2000);

      void broadcastEvent("new_photo", {
        id: newPhoto.id,
        senderId: newPhoto.senderId,
        senderName: newPhoto.senderName,
        senderAvatar: newPhoto.senderAvatar,
        imagePath: newPhoto.imagePath,
        mediaType: newPhoto.mediaType,
        videoPath: newPhoto.videoPath,
        caption: newPhoto.caption,
        createdAt: newPhoto.createdAt,
      });

      return true;
    } finally {
      setSendingPhoto(false);
    }
  };

  const handleSendReaction = async (photoId: string, key: ReactionKey) => {
    const normalized = normalizeReactionKey(key);
    const updatedQuick = mergeRecentReactions(quickReactions, normalized);
    setQuickReactions(updatedQuick);
    saveRecentReactions(updatedQuick);

    setPhotos((prev) =>
      prev.map((item) => {
        if (item.id !== photoId) return item;
        const nextList = [
          normalized,
          ...item.recentReactions.filter(
            (k) => normalizeReactionKey(k) !== normalized,
          ),
        ].slice(0, 5);
        return { ...item, hasReaction: true, recentReactions: nextList };
      }),
    );

    const res = await sendReactionAction({ photoId, reactionKey: normalized });
    if (!res.error) {
      void broadcastEvent("reaction", {
        photoId,
        reactionKey: normalized,
        userId: currentUser.id,
      });
    }
  };

  const handleSendMessage = async (
    content: string,
    photoId: string | null = null,
  ) => {
    setSendingMessage(true);
    try {
      const res = await sendMessageAction({ photoId, content });
      if (res.error || !res.id) return;

      const nextMsg: PhotoMessageItem = {
        id: res.id,
        coupleId,
        photoId,
        userId: currentUser.id,
        senderName: currentUser.displayName,
        content,
        createdAt: res.createdAt ?? new Date().toISOString(),
      };

      setChatMessages((prev) => [...prev, nextMsg]);
      void broadcastEvent("message", nextMsg as unknown as Record<string, unknown>);
    } finally {
      setSendingMessage(false);
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    const res = await deletePhotoAction(photoId);
    if (res.ok) {
      setPhotos((prev) => prev.filter((item) => item.id !== photoId));
      void broadcastEvent("delete_photo", { photoId });
    }
  };

  const handleCreateMilestone = async (input: {
    title: string;
    description?: string | null;
    eventDate: string;
    coverPath?: string | null;
    isRecurring: boolean;
  }): Promise<{ error?: string }> => {
    const res = await createMilestoneAction(input);
    if (res.error || !res.milestone) {
      return { error: res.error ?? "Không thể lưu kỷ niệm." };
    }
    setMilestones((prev) => [res.milestone!, ...prev]);
    void broadcastEvent(
      "milestone_added",
      res.milestone as unknown as Record<string, unknown>,
    );
    return {};
  };

  const handleDeleteMilestone = async (id: string) => {
    const res = await deleteMilestoneAction(id);
    if (res.ok) {
      setMilestones((prev) => prev.filter((m) => m.id !== id));
      void broadcastEvent("milestone_deleted", { id });
    }
  };

  const handleCreateBucketItem = async (
    title: string,
  ): Promise<{ error?: string }> => {
    const res = await createBucketItemAction({ title });
    if (res.error || !res.item) {
      return { error: res.error ?? "Không thể thêm mục mới." };
    }
    setBucketItems((prev) => [res.item!, ...prev]);
    void broadcastEvent(
      "bucket_added",
      res.item as unknown as Record<string, unknown>,
    );
    return {};
  };

  const handleToggleBucketItem = async (id: string, isCompleted: boolean) => {
    setBucketItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, isCompleted } : item,
      ),
    );
    const res = await toggleBucketItemAction({ id, isCompleted });
    if (res.item) {
      setBucketItems((prev) =>
        prev.map((item) => (item.id === id ? res.item! : item)),
      );
      void broadcastEvent(
        "bucket_toggled",
        res.item as unknown as Record<string, unknown>,
      );
    }
  };

  const handleDeleteBucketItem = async (id: string) => {
    const res = await deleteBucketItemAction(id);
    if (res.ok) {
      setBucketItems((prev) => prev.filter((item) => item.id !== id));
      void broadcastEvent("bucket_deleted", { id });
    }
  };

  const handleConfirmSaveMemory = async () => {
    if (!saveMemoryPhoto || !saveMemoryTitle.trim() || savingMemory) return;
    setSavingMemory(true);
    const res = await handleCreateMilestone({
      title: saveMemoryTitle.trim(),
      description: saveMemoryPhoto.caption,
      eventDate: saveMemoryPhoto.createdAt.slice(0, 10),
      coverPath: saveMemoryPhoto.imagePath,
      isRecurring: false,
    });
    setSavingMemory(false);
    if (!res.error) {
      setSaveMemoryPhoto(null);
      setSaveMemoryTitle("");
      setActiveScreen("journal");
    }
  };

  return (
    <div className="fixed inset-0 h-dvh w-full overflow-hidden bg-canvas text-ink">
      <AppShell className="justify-between gap-2.5">
        {/* TopBar chung gọn nhẹ */}
        <TopBar
          className="shrink-0 py-0.5"
          left={
            <button
              type="button"
              onClick={() => setActiveScreen("space")}
              className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface py-1 pr-3 pl-1 transition-transform active:scale-95 cursor-pointer"
            >
              <Avatar
                src={partner.avatarUrl}
                name={partner.displayName}
                size="sm"
                online={partnerOnline}
              />
              <span className="max-w-[92px] truncate text-caption font-semibold text-ink">
                {partner.displayName}
              </span>
            </button>
          }
          center={
            <button
              type="button"
              onClick={() => setActiveScreen("inlove")}
              className="min-h-11 transition-transform active:scale-95 cursor-pointer"
            >
              <Pill
                tone="default"
                icon={
                  <Heart
                    className="size-3.5 fill-primary text-primary"
                    strokeWidth={2}
                  />
                }
              >
                <span className="tabular-nums">{loveDays} ngày</span>
              </Pill>
            </button>
          }
          right={
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? "Chuyển sang giao diện Sáng"
                  : "Chuyển sang giao diện Tối"
              }
              className="flex size-11 items-center justify-center rounded-full border border-line bg-surface text-ink-sec transition-transform hover:text-ink active:scale-95 cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="size-4" strokeWidth={2} />
              ) : (
                <Moon className="size-4" strokeWidth={2} />
              )}
            </button>
          }
        />

        {/* Vùng nội dung chính của 6 màn hình */}
        <main className="min-h-0 flex-1 overflow-hidden">
          {activeScreen === "camera" ? (
            <LocketCameraView
              active={activeScreen === "camera"}
              sending={sendingPhoto}
              sentNotice={sentNotice}
              errorMsg={cameraErrorMsg}
              onSendDraft={handleSendDraft}
              onOpenMoments={() => setActiveScreen("moments")}
            />
          ) : null}

          {activeScreen === "moments" ? (
            <MomentsScreen
              photos={photos}
              activePhotoIndex={activePhotoIndex}
              currentUserId={currentUser.id}
              serverNowMs={serverNowMs}
              quickReactions={quickReactions}
              sendingMessage={sendingMessage}
              onSelectPhotoIndex={setActivePhotoIndex}
              onSendReaction={handleSendReaction}
              onSendReply={async (photoId, content) => {
                await handleSendMessage(content, photoId);
                setActiveScreen("chat");
              }}
              onDeletePhoto={handleDeletePhoto}
              onSaveAsMilestone={(photo) => {
                setSaveMemoryPhoto(photo);
                setSaveMemoryTitle(photo.caption ?? "Khoảnh khắc đáng nhớ");
              }}
              onOpenCamera={() => setActiveScreen("camera")}
            />
          ) : null}

          {activeScreen === "inlove" ? (
            <InLoveCounterScreen
              loveStartDate={loveStartDate}
              serverNowIso={serverNowIso}
              currentUser={currentUser}
              partner={partner}
              partnerOnline={partnerOnline}
              latestPhotoUrl={latestPhoto?.signedUrl ?? null}
              onOpenMoments={() => {
                setActivePhotoIndex(0);
                setActiveScreen("moments");
              }}
            />
          ) : null}

          {activeScreen === "journal" ? (
            <JournalBucketScreen
              milestones={milestones}
              bucketItems={bucketItems}
              serverNowIso={serverNowIso}
              onCreateBucketItem={handleCreateBucketItem}
              onToggleBucketItem={handleToggleBucketItem}
              onDeleteBucketItem={handleDeleteBucketItem}
              onCreateMilestone={handleCreateMilestone}
              onDeleteMilestone={handleDeleteMilestone}
            />
          ) : null}

          {activeScreen === "chat" ? (
            <CoupleChatView
              currentUser={currentUser}
              partner={partner}
              partnerOnline={partnerOnline}
              photos={photos}
              messages={chatMessages}
              serverNowMs={serverNowMs}
              sending={sendingMessage}
              onSendMessage={(content) => handleSendMessage(content, null)}
              onSelectPhoto={(idx) => {
                setActivePhotoIndex(idx);
                setActiveScreen("moments");
              }}
            />
          ) : null}

          {activeScreen === "space" ? (
            <CoupleSpaceScreen
              coupleId={coupleId}
              loveStartDate={loveStartDate}
              loveDays={loveDays}
              pairingCode={pairingCode}
              currentUser={currentUser}
              latestPhoto={latestPhoto}
              onLoveDateUpdated={(nextDate) => {
                setLoveStartDate(nextDate);
                void broadcastEvent("love_date_updated", {
                  loveStartDate: nextDate,
                });
              }}
              onProfileUpdated={(patch) => {
                setCurrentUser((prev) => ({
                  ...prev,
                  nickname: patch.nickname,
                  displayName: patch.nickname || prev.displayName,
                  birthday: patch.birthday,
                }));
                void broadcastEvent("profile_updated", {
                  userId: currentUser.id,
                  nickname: patch.nickname,
                  birthday: patch.birthday,
                });
              }}
              onOpenMoments={() => {
                setActivePhotoIndex(0);
                setActiveScreen("moments");
              }}
            />
          ) : null}
        </main>

        {/* Thanh điều hướng dưới 6 màn hình */}
        <BottomNav
          activeScreen={activeScreen}
          onChange={handleSelectScreen}
          unreadChatCount={unreadChatCount}
        />
      </AppShell>

      {/* Dialog lưu nhanh ảnh Locket thành kỷ niệm */}
      {saveMemoryPhoto ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Lưu ảnh vào nhật ký kỷ niệm"
          className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-[360px] space-y-3 rounded-card border border-line bg-surface p-5">
            <h2 className="text-body font-bold text-ink">
              Lưu vào nhật ký kỷ niệm
            </h2>
            <Input
              value={saveMemoryTitle}
              onChange={(e) => setSaveMemoryTitle(e.target.value)}
              placeholder="Đặt tên cho kỷ niệm này..."
              maxLength={120}
            />
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setSaveMemoryPhoto(null);
                  setSaveMemoryTitle("");
                }}
              >
                Hủy
              </Button>
              <Button
                loading={savingMemory}
                disabled={!saveMemoryTitle.trim()}
                onClick={() => void handleConfirmSaveMemory()}
              >
                Lưu lại
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
