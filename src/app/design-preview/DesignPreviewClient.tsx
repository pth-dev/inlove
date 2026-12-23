"use client";

import { useState } from "react";
import { Heart, Moon, Sun } from "lucide-react";
import {
  AppShell,
  BottomNav,
  TopBar,
  useTheme,
  type AppScreenId,
} from "@/components/layout";
import { Avatar, Pill } from "@/components/ui";
import { CoupleChatView } from "@/features/locket/components/CoupleChatView";
import { MomentsScreen } from "@/features/locket/components/MomentsScreen";
import { DEFAULT_QUICK_REACTIONS } from "@/features/locket/lib/reactions";
import type { LocketPhotoItem, PhotoMessageItem } from "@/features/locket/types";
import { InLoveCounterScreen } from "@/features/love/components/InLoveCounterScreen";
import type {
  LoveMemberProfile,
  LoveMilestoneView,
} from "@/features/love/components/LoveHubSheet";
import { calculateLoveDuration } from "@/features/love/lib/love-math";
import { JournalBucketScreen } from "@/features/memories/components/JournalBucketScreen";
import type { BucketItem } from "@/features/memories/types";
import { CoupleSpaceScreen } from "@/features/settings/components/CoupleSpaceScreen";
import {
  CAMERA_FILTERS,
  getCameraFilter,
  type CameraFilterId,
} from "@/lib/image/filters";
import { cn } from "@/lib/utils/cn";

const PREVIEW_NOW_ISO = "2026-12-23T08:42:19+07:00";
const PREVIEW_LOVE_START = "2025-12-16";

const ME: LoveMemberProfile = {
  id: "u-me",
  displayName: "Quang Huy",
  nickname: "Quang Huy",
  avatarUrl: null,
  birthday: "2002-08-12",
};

const PARTNER: LoveMemberProfile = {
  id: "u-partner",
  displayName: "Minh Anh",
  nickname: "Minh Anh",
  avatarUrl: null,
  birthday: "2004-03-05",
};

const INITIAL_PHOTOS: LocketPhotoItem[] = [
  {
    id: "p1",
    coupleId: "c-demo",
    senderId: PARTNER.id,
    senderName: PARTNER.displayName,
    senderAvatar: null,
    imagePath: "c-demo/p1.webp",
    signedUrl: "/preview/sunset.svg",
    mediaType: "image",
    videoPath: null,
    signedVideoUrl: null,
    caption: "Chiều nay trời mát lắm, đi dạo không anh",
    createdAt: "2026-12-23T08:38:00+07:00",
    hasReaction: true,
    recentReactions: ["2764-fe0f"],
  },
  {
    id: "p2",
    coupleId: "c-demo",
    senderId: ME.id,
    senderName: ME.displayName,
    senderAvatar: null,
    imagePath: "c-demo/p2.webp",
    signedUrl: "/preview/coffee.svg",
    mediaType: "image",
    videoPath: null,
    signedVideoUrl: null,
    caption: "Cà phê sáng đợi em",
    createdAt: "2026-12-23T06:15:00+07:00",
    hasReaction: true,
    recentReactions: ["1f60d"],
  },
  {
    id: "p3",
    coupleId: "c-demo",
    senderId: PARTNER.id,
    senderName: PARTNER.displayName,
    senderAvatar: null,
    imagePath: "c-demo/p3.webp",
    signedUrl: "/preview/night.svg",
    mediaType: "image",
    videoPath: null,
    signedVideoUrl: null,
    caption: "Đèn phố tối nay yên tĩnh ghê",
    createdAt: "2026-12-22T21:10:00+07:00",
    hasReaction: false,
    recentReactions: [],
  },
  {
    id: "p4",
    coupleId: "c-demo",
    senderId: ME.id,
    senderName: ME.displayName,
    senderAvatar: null,
    imagePath: "c-demo/p4.webp",
    signedUrl: "/preview/sea.svg",
    mediaType: "image",
    videoPath: null,
    signedVideoUrl: null,
    caption: "Muốn đi biển lại một chuyến",
    createdAt: "2026-12-20T17:45:00+07:00",
    hasReaction: true,
    recentReactions: ["1f525"],
  },
];

const INITIAL_MESSAGES: PhotoMessageItem[] = [
  {
    id: "m1",
    coupleId: "c-demo",
    photoId: "p1",
    userId: PARTNER.id,
    senderName: PARTNER.displayName,
    content: "Tối nay 7h anh qua đón em đi ăn mì cay nha?",
    createdAt: "2026-12-23T08:39:00+07:00",
  },
  {
    id: "m2",
    coupleId: "c-demo",
    photoId: null,
    userId: ME.id,
    senderName: ME.displayName,
    content: "Nhất trí, anh xong việc sớm sẽ ghé qua đón em ngay.",
    createdAt: "2026-12-23T08:40:00+07:00",
  },
];

const INITIAL_MILESTONES: LoveMilestoneView[] = [
  {
    id: "ms1",
    coupleId: "c-demo",
    title: "Kỷ niệm tròn 1 năm",
    description: "Ăn tối tại quán nhỏ quen thuộc, chụp 12 tấm Locket.",
    eventDate: "2026-12-16",
    coverPath: null,
    signedCoverUrl: "/preview/sunset.svg",
    isRecurring: true,
    createdAt: "2026-12-16T20:00:00+07:00",
  },
  {
    id: "ms2",
    coupleId: "c-demo",
    title: "Chuyến đi Đà Lạt đầu tiên",
    description: "Dậy từ 4 rưỡi sáng đi săn mây ở Cầu Đất.",
    eventDate: "2026-09-02",
    coverPath: null,
    signedCoverUrl: "/preview/coffee.svg",
    isRecurring: false,
    createdAt: "2026-09-02T10:00:00+07:00",
  },
];

const INITIAL_BUCKET: BucketItem[] = [
  {
    id: "b1",
    coupleId: "c-demo",
    createdBy: ME.id,
    title: "Đón bình minh cùng nhau ở Đà Lạt",
    isCompleted: true,
    completedAt: "2026-09-02T06:00:00+07:00",
    createdAt: "2026-05-01T10:00:00+07:00",
  },
  {
    id: "b2",
    coupleId: "c-demo",
    createdBy: PARTNER.id,
    title: "In một cuốn photobook từ ảnh Locket của hai đứa",
    isCompleted: true,
    completedAt: "2026-12-16T18:00:00+07:00",
    createdAt: "2026-08-12T10:00:00+07:00",
  },
  {
    id: "b3",
    coupleId: "c-demo",
    createdBy: PARTNER.id,
    title: "Đi nghe nhạc acoustic ngoài trời",
    isCompleted: false,
    completedAt: null,
    createdAt: "2026-10-10T10:00:00+07:00",
  },
  {
    id: "b4",
    coupleId: "c-demo",
    createdBy: ME.id,
    title: "Tự nấu bữa tối kỷ niệm mốc 400 ngày",
    isCompleted: false,
    completedAt: null,
    createdAt: "2026-12-18T10:00:00+07:00",
  },
];

export function DesignPreviewClient() {
  const { theme, toggleTheme } = useTheme();
  const [activeScreen, setActiveScreen] = useState<AppScreenId>("inlove");
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [photos, setPhotos] = useState(INITIAL_PHOTOS);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [milestones, setMilestones] = useState(INITIAL_MILESTONES);
  const [bucketItems, setBucketItems] = useState(INITIAL_BUCKET);
  const [loveStartDate, setLoveStartDate] = useState(PREVIEW_LOVE_START);
  const [filterId, setFilterId] = useState<CameraFilterId>("original");
  const [previewCaption, setPreviewCaption] = useState("Cà phê sáng đợi em");
  const [camNotice, setCamNotice] = useState<string | null>(null);

  const serverNowMs = Date.parse(PREVIEW_NOW_ISO);
  const loveDays = calculateLoveDuration(
    new Date(`${loveStartDate}T00:00:00`),
    new Date(PREVIEW_NOW_ISO),
  ).totalDays;

  const activeFilter = getCameraFilter(filterId);

  return (
    <div className="fixed inset-0 h-dvh w-full overflow-hidden bg-canvas text-ink">
      <AppShell className="justify-between gap-2.5">
        <TopBar
          className="shrink-0 py-0.5"
          left={
            <button
              type="button"
              onClick={() => setActiveScreen("space")}
              className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface py-1 pr-3 pl-1 cursor-pointer"
            >
              <Avatar name={PARTNER.displayName} size="sm" online />
              <span className="text-caption font-semibold text-ink">
                {PARTNER.displayName}
              </span>
            </button>
          }
          center={
            <button
              type="button"
              onClick={() => setActiveScreen("inlove")}
              className="min-h-11 cursor-pointer"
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
              aria-label="Đổi chế độ Sáng hoặc Tối"
              className="flex size-11 items-center justify-center rounded-full border border-line bg-surface text-ink-sec hover:text-ink cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="size-4" strokeWidth={2} />
              ) : (
                <Moon className="size-4" strokeWidth={2} />
              )}
            </button>
          }
        />

        <main className="min-h-0 flex-1 overflow-hidden">
          {activeScreen === "camera" ? (
            <div className="flex h-full min-h-0 flex-col justify-between gap-2.5">
              <div className="flex min-h-0 flex-1 items-center justify-center">
                <div className="relative aspect-square w-full max-w-[min(100%,46dvh)] overflow-hidden rounded-frame border border-line bg-surface">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/preview/coffee.svg"
                    alt="Khung ngắm Locket Camera"
                    style={{ filter: activeFilter.cssFilter }}
                    className="size-full object-cover transition-all duration-200"
                  />
                  <div className="absolute inset-x-4 bottom-4 flex justify-center">
                    <input
                      type="text"
                      value={previewCaption}
                      onChange={(e) => setPreviewCaption(e.target.value)}
                      aria-label="Chú thích mẫu"
                      className="w-full max-w-[260px] rounded-full border border-primary-fg/20 bg-overlay px-4 py-1.5 text-center text-body-sm font-medium text-primary-fg backdrop-blur-md focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {camNotice ? (
                <p className="text-center text-caption font-medium text-secondary">
                  {camNotice}
                </p>
              ) : null}

              <div className="no-scrollbar flex shrink-0 items-center justify-center gap-1.5 overflow-x-auto py-0.5">
                {CAMERA_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterId(f.id)}
                    className={cn(
                      "min-h-8 shrink-0 rounded-full border px-3 text-caption font-semibold cursor-pointer",
                      f.id === filterId
                        ? "border-primary bg-primary text-primary-fg"
                        : "border-line bg-surface-high text-ink-sec",
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex shrink-0 items-center justify-center py-1">
                <button
                  type="button"
                  aria-label="Chụp thử ảnh Locket"
                  onClick={() => {
                    setCamNotice(`Đã chụp mẫu (${activeFilter.label}).`);
                    window.setTimeout(() => setCamNotice(null), 2000);
                  }}
                  className="flex size-20 items-center justify-center rounded-full border-4 border-secondary p-1.5 transition-transform active:scale-92 cursor-pointer"
                >
                  <span className="size-full rounded-full border border-line bg-primary-fg" />
                </button>
              </div>
            </div>
          ) : null}

          {activeScreen === "moments" ? (
            <MomentsScreen
              photos={photos}
              activePhotoIndex={activePhotoIndex}
              currentUserId={ME.id}
              serverNowMs={serverNowMs}
              quickReactions={[...DEFAULT_QUICK_REACTIONS]}
              sendingMessage={false}
              onSelectPhotoIndex={setActivePhotoIndex}
              onSendReaction={async () => undefined}
              onSendReply={async (photoId, content) => {
                setMessages((prev) => [
                  ...prev,
                  {
                    id: `m-${Date.now()}`,
                    coupleId: "c-demo",
                    photoId,
                    userId: ME.id,
                    senderName: ME.displayName,
                    content,
                    createdAt: PREVIEW_NOW_ISO,
                  },
                ]);
                setActiveScreen("chat");
              }}
              onDeletePhoto={async (id) => {
                setPhotos((prev) => prev.filter((p) => p.id !== id));
              }}
              onSaveAsMilestone={() => setActiveScreen("journal")}
              onOpenCamera={() => setActiveScreen("camera")}
            />
          ) : null}

          {activeScreen === "inlove" ? (
            <InLoveCounterScreen
              loveStartDate={loveStartDate}
              serverNowIso={PREVIEW_NOW_ISO}
              currentUser={ME}
              partner={PARTNER}
              partnerOnline
              latestPhotoUrl={photos[0]?.signedUrl ?? null}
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
              serverNowIso={PREVIEW_NOW_ISO}
              onCreateBucketItem={async (title) => {
                setBucketItems((prev) => [
                  {
                    id: `b-${Date.now()}`,
                    coupleId: "c-demo",
                    createdBy: ME.id,
                    title,
                    isCompleted: false,
                    completedAt: null,
                    createdAt: PREVIEW_NOW_ISO,
                  },
                  ...prev,
                ]);
                return {};
              }}
              onToggleBucketItem={async (id, isCompleted) => {
                setBucketItems((prev) =>
                  prev.map((item) =>
                    item.id === id ? { ...item, isCompleted } : item,
                  ),
                );
              }}
              onDeleteBucketItem={async (id) => {
                setBucketItems((prev) => prev.filter((item) => item.id !== id));
              }}
              onCreateMilestone={async (input) => {
                setMilestones((prev) => [
                  {
                    id: `ms-${Date.now()}`,
                    coupleId: "c-demo",
                    title: input.title,
                    description: input.description ?? null,
                    eventDate: input.eventDate,
                    coverPath: null,
                    signedCoverUrl: null,
                    isRecurring: input.isRecurring,
                    createdAt: PREVIEW_NOW_ISO,
                  },
                  ...prev,
                ]);
                return {};
              }}
              onDeleteMilestone={async (id) => {
                setMilestones((prev) => prev.filter((m) => m.id !== id));
              }}
            />
          ) : null}

          {activeScreen === "chat" ? (
            <CoupleChatView
              currentUser={ME}
              partner={PARTNER}
              partnerOnline
              photos={photos}
              messages={messages}
              serverNowMs={serverNowMs}
              sending={false}
              onSendMessage={async (content) => {
                setMessages((prev) => [
                  ...prev,
                  {
                    id: `m-${Date.now()}`,
                    coupleId: "c-demo",
                    photoId: null,
                    userId: ME.id,
                    senderName: ME.displayName,
                    content,
                    createdAt: PREVIEW_NOW_ISO,
                  },
                ]);
              }}
              onSelectPhoto={(idx) => {
                setActivePhotoIndex(idx);
                setActiveScreen("moments");
              }}
            />
          ) : null}

          {activeScreen === "space" ? (
            <CoupleSpaceScreen
              coupleId="c-demo"
              loveStartDate={loveStartDate}
              loveDays={loveDays}
              pairingCode="INLOVE-7K9Q"
              currentUser={ME}
              latestPhoto={photos[0] ?? null}
              onLoveDateUpdated={setLoveStartDate}
              onProfileUpdated={() => undefined}
              onOpenMoments={() => setActiveScreen("moments")}
            />
          ) : null}
        </main>

        <BottomNav activeScreen={activeScreen} onChange={setActiveScreen} />
      </AppShell>
    </div>
  );
}
