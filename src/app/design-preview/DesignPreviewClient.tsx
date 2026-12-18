"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Calendar,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  RefreshCw,
  Send,
  Settings,
  Share2,
  Sparkles,
  Zap,
} from "lucide-react";
import { AppShell, ScreenHeader, TopBar } from "@/components/layout";
import {
  Avatar,
  AvatarPair,
  Button,
  EmptyState,
  IconButton,
  Input,
  PhotoFrame,
  Pill,
  SegmentedControl,
  Skeleton,
  StatCard,
  Thumbnail,
} from "@/components/ui";
import { ReactionIcon } from "@/features/locket/components/ReactionIcon";
import { REACTIONS, type ReactionKey } from "@/features/locket/lib/reactions";
import {
  calculateLoveDuration,
  getNextMilestone,
  getZodiacSign,
} from "@/features/love/lib/love-math";
import { cn } from "@/lib/utils/cn";

type PreviewTab =
  | "camera"
  | "viewer"
  | "history"
  | "counter"
  | "onboarding"
  | "uikit";

const PREVIEW_TABS: readonly { id: PreviewTab; label: string }[] = [
  { id: "camera", label: "1. Camera" },
  { id: "viewer", label: "2. Xem ảnh" },
  { id: "history", label: "3. Lịch sử" },
  { id: "counter", label: "4. Đếm ngày" },
  { id: "onboarding", label: "5. Link mời" },
  { id: "uikit", label: "UI Kit" },
];

const SAMPLE_PHOTOS = [
  {
    id: "p1",
    src: "/preview/sunset.svg",
    sender: "Minh Anh",
    time: "2 phút trước",
    caption: "Nhớ anh quá",
    hasReaction: true,
    day: 16,
  },
  {
    id: "p2",
    src: "/preview/coffee.svg",
    sender: "Quang Huy",
    time: "3 giờ trước",
    caption: "Cà phê sáng một mình",
    hasReaction: true,
    day: 15,
  },
  {
    id: "p3",
    src: "/preview/night.svg",
    sender: "Minh Anh",
    time: "Hôm qua",
    caption: "Trăng hôm nay đẹp quá",
    hasReaction: false,
    day: 12,
  },
  {
    id: "p4",
    src: "/preview/sea.svg",
    sender: "Quang Huy",
    time: "3 ngày trước",
    caption: "Muốn đi biển nữa",
    hasReaction: true,
    day: 8,
  },
  {
    id: "p5",
    src: "/preview/coffee.svg",
    sender: "Minh Anh",
    time: "5 ngày trước",
    caption: "Trà chiều cùng nhau",
    hasReaction: true,
    day: 6,
  },
  {
    id: "p6",
    src: "/preview/sunset.svg",
    sender: "Quang Huy",
    time: "1 tuần trước",
    caption: "Hoàng hôn hôm đó",
    hasReaction: false,
    day: 4,
  },
];

const CALENDAR_PHOTO_MAP: Record<number, { src: string; hasReaction: boolean }> =
  {
    2: { src: "/preview/coffee.svg", hasReaction: false },
    4: { src: "/preview/sea.svg", hasReaction: true },
    6: { src: "/preview/night.svg", hasReaction: false },
    8: { src: "/preview/sea.svg", hasReaction: true },
    10: { src: "/preview/coffee.svg", hasReaction: true },
    12: { src: "/preview/night.svg", hasReaction: false },
    14: { src: "/preview/sunset.svg", hasReaction: true },
    15: { src: "/preview/coffee.svg", hasReaction: true },
    16: { src: "/preview/sunset.svg", hasReaction: true },
  };

const RAIN_OFFSETS = [12, 28, 46, 63, 79, 22, 54, 71];

interface RainParticle {
  id: number;
  reaction: ReactionKey;
  leftPercent: number;
  delay: number;
}

export function DesignPreviewClient() {
  const [activeTab, setActiveTab] = useState<PreviewTab>("camera");

  return (
    <div className="fixed inset-0 flex h-dvh w-full flex-col overflow-hidden bg-bg text-text">
      {/* Thanh chuyển 5 màn hình preview — luôn chừa safe-area trên để không bị tai thỏ che */}
      <nav
        aria-label="Chuyển màn hình xem thử"
        className="z-50 shrink-0 border-b border-border bg-bg pt-safe"
      >
        <div className="mx-auto grid max-w-app grid-cols-3 gap-1.5 px-4 pb-2.5">
          {PREVIEW_TABS.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "min-h-9 touch-manipulation rounded-full px-2 text-caption font-semibold transition-colors cursor-pointer select-none",
                  active
                    ? "bg-accent text-accent-fg"
                    : "bg-surface text-text-muted border border-border active:bg-surface-2",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Khung màn hình vừa khít phần chiều cao còn lại (100% không scroll) */}
      <main className="relative min-h-0 flex-1 overflow-hidden">
        {activeTab === "camera" ? (
          <CameraPreviewScreen
            onOpenHistory={() => setActiveTab("history")}
            onOpenViewer={() => setActiveTab("viewer")}
            onOpenCounter={() => setActiveTab("counter")}
            onOpenOnboarding={() => setActiveTab("onboarding")}
          />
        ) : null}
        {activeTab === "viewer" ? (
          <ViewerPreviewScreen onBack={() => setActiveTab("camera")} />
        ) : null}
        {activeTab === "history" ? (
          <HistoryPreviewScreen
            onBack={() => setActiveTab("camera")}
            onSelectPhoto={() => setActiveTab("viewer")}
          />
        ) : null}
        {activeTab === "counter" ? (
          <CounterPreviewScreen onBack={() => setActiveTab("camera")} />
        ) : null}
        {activeTab === "onboarding" ? <OnboardingPreviewScreen /> : null}
        {activeTab === "uikit" ? <UiKitPreviewScreen /> : null}
      </main>
    </div>
  );
}

/* ==================== 1. Camera (Màn hình mở app — chuẩn Locket) ==================== */
function CameraPreviewScreen({
  onOpenHistory,
  onOpenViewer,
  onOpenCounter,
  onOpenOnboarding,
}: {
  onOpenHistory: () => void;
  onOpenViewer: () => void;
  onOpenCounter: () => void;
  onOpenOnboarding: () => void;
}) {
  const [flashOn, setFlashOn] = useState(false);
  const [zoom, setZoom] = useState<"1x" | "2x">("1x");
  const [captured, setCaptured] = useState(false);

  return (
    <AppShell disableTopSafe className="justify-between gap-2 pt-1">
      <TopBar
        className="shrink-0 py-1"
        left={
          <button
            type="button"
            onClick={onOpenViewer}
            aria-label="Xem ảnh mới nhất từ Minh Anh"
            className="touch-manipulation rounded-full cursor-pointer transition-transform active:scale-95"
          >
            <Avatar name="Minh Anh" size="md" ring="love" />
          </button>
        }
        center={
          <button
            type="button"
            onClick={onOpenCounter}
            className="touch-manipulation cursor-pointer transition-transform active:scale-95"
          >
            <Pill
              tone="love"
              icon={<Heart className="size-4 fill-love text-love" />}
            >
              <span className="tabular-nums">365 ngày</span>
            </Pill>
          </button>
        }
        right={
          <IconButton
            label="Cài đặt và link mời"
            onClick={onOpenOnboarding}
            icon={<Settings className="size-5" strokeWidth={2} />}
          />
        }
      />

      {/* Khung ngắm vuông bo góc 40px tự co giãn theo chiều cao màn hình */}
      <div className="flex min-h-0 flex-1 items-center justify-center py-1">
        <PhotoFrame
          src="/preview/coffee.svg"
          alt="Khung ngắm camera"
          caption={captured ? "Đã chụp — sẵn sàng gửi" : null}
          className=""
        >
          {/* Flash nằm góc trên trái khung ngắm như Locket */}
          <div className="absolute top-3.5 left-3.5">
            <IconButton
              label={flashOn ? "Tắt đèn flash" : "Bật đèn flash"}
              variant={flashOn ? "love" : "overlay"}
              onClick={() => setFlashOn((v) => !v)}
              icon={<Zap className="size-5" strokeWidth={2} />}
            />
          </div>

          {/* Zoom 1x/2x nằm góc trên phải khung ngắm */}
          <div className="absolute top-3.5 right-3.5">
            <button
              type="button"
              onClick={() => setZoom((z) => (z === "1x" ? "2x" : "1x"))}
              aria-label="Đổi mức thu phóng"
              className="flex size-11 touch-manipulation items-center justify-center rounded-full bg-overlay text-caption font-bold text-text backdrop-blur-md cursor-pointer transition-transform active:scale-95"
            >
              {zoom}
            </button>
          </div>
        </PhotoFrame>
      </div>

      {/* Hàng điều khiển đối xứng 3 cột: Thư viện | Nút chụp 80px CHÍNH GIỮA | Đổi cam */}
      <div className="grid w-full shrink-0 grid-cols-3 items-center justify-items-center py-1">
        <IconButton
          label="Chọn ảnh từ thư viện"
          size="lg"
          onClick={onOpenHistory}
          icon={<ImageIcon className="size-6" strokeWidth={2} />}
        />

        <button
          type="button"
          aria-label="Chụp ảnh"
          onClick={() => {
            setCaptured(true);
            window.setTimeout(() => setCaptured(false), 1600);
          }}
          className="flex size-20 touch-manipulation items-center justify-center rounded-full border-4 border-accent p-1.5 shadow-glow-accent transition-transform active:scale-90 cursor-pointer"
        >
          <span className="size-full rounded-full bg-text" />
        </button>

        <IconButton
          label="Đổi camera trước sau"
          size="lg"
          icon={<RefreshCw className="size-6" strokeWidth={2} />}
        />
      </div>

      {/* Dải cuối: ảnh mới nhất + Lịch sử */}
      <div className="flex shrink-0 flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenViewer}
          className="flex touch-manipulation items-center gap-2.5 rounded-full bg-surface border border-border py-1 pr-3.5 pl-1.5 transition-colors hover:bg-surface-2 cursor-pointer"
        >
          <span className="size-8 overflow-hidden rounded-full border border-love">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/preview/sunset.svg"
              alt="Ảnh mới nhất từ Minh Anh"
              className="size-full object-cover"
            />
          </span>
          <span className="text-left">
            <span className="block text-caption font-semibold leading-tight text-text">
              Minh Anh vừa gửi ảnh
            </span>
            <span className="block text-[11px] leading-tight text-text-muted">
              Chạm để xem ngay
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenHistory}
          className="inline-flex min-h-9 touch-manipulation items-center gap-1 rounded-full px-4 text-body-sm font-semibold text-text-muted hover:text-text cursor-pointer"
        >
          <ChevronUp className="size-4" strokeWidth={2} />
          <span>Lịch sử</span>
        </button>
      </div>
    </AppShell>
  );
}

/* ==================== 2. Xem ảnh + Reaction + Trả lời ==================== */
function ViewerPreviewScreen({ onBack }: { onBack: () => void }) {
  const prefersReducedMotion = useReducedMotion();
  const [reply, setReply] = useState("");
  const [sentReply, setSentReply] = useState<string | null>(null);
  const [particles, setParticles] = useState<RainParticle[]>([]);
  const [particleSeed, setParticleSeed] = useState(0);

  const triggerReaction = (key: ReactionKey) => {
    if (prefersReducedMotion) return;
    const baseId = particleSeed + 1;
    setParticleSeed(baseId + RAIN_OFFSETS.length);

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
  };

  return (
    <AppShell disableTopSafe className="relative justify-between gap-2 pt-1">
      {/* Hiệu ứng mưa icon reaction (SVG lucide-react, không emoji) */}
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

      <TopBar
        className="shrink-0 py-1"
        left={
          <IconButton
            label="Quay lại camera"
            onClick={onBack}
            icon={<ChevronLeft className="size-6" strokeWidth={2} />}
          />
        }
        center={
          <div className="flex items-center gap-2.5">
            <Avatar name="Minh Anh" size="sm" ring="love" />
            <div className="text-left">
              <p className="text-body-sm font-bold leading-tight text-text">
                Minh Anh
              </p>
              <p className="text-caption leading-tight text-text-muted">
                2 phút trước
              </p>
            </div>
          </div>
        }
        right={
          <IconButton
            label="Tin nhắn"
            icon={<MessageCircle className="size-5" strokeWidth={2} />}
          />
        }
      />

      <div className="flex min-h-0 flex-1 items-center justify-center py-1">
        <PhotoFrame
          src="/preview/sunset.svg"
          alt="Ảnh hoàng hôn của Minh Anh"
          caption="Nhớ anh quá"
          className=""
        >
          {sentReply ? (
            <div className="absolute top-3.5 right-3.5 max-w-[80%] truncate rounded-full bg-overlay px-3.5 py-1.5 text-caption font-medium text-text backdrop-blur-md">
              Đã gửi: {sentReply}
            </div>
          ) : null}
        </PhotoFrame>
      </div>

      <div className="flex shrink-0 flex-col gap-2.5">
        {/* Hàng 5 nút reaction icon */}
        <div
          role="group"
          aria-label="Thả cảm xúc"
          className="flex items-center justify-between rounded-full bg-surface border border-border px-2 py-1"
        >
          {REACTIONS.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-label={item.label}
              onClick={() => triggerReaction(item.key)}
              className="flex size-11 touch-manipulation items-center justify-center rounded-full transition-transform hover:bg-surface-2 active:scale-125 cursor-pointer"
            >
              <ReactionIcon reactionKey={item.key} className="size-7" />
            </button>
          ))}
        </div>

        {/* Ô trả lời */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!reply.trim()) return;
            setSentReply(reply.trim());
            setReply("");
          }}
        >
          <Input
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="Trả lời Minh Anh..."
            rightSlot={
              <button
                type="submit"
                aria-label="Gửi tin nhắn"
                className="flex size-9 touch-manipulation items-center justify-center rounded-full bg-accent text-accent-fg transition-transform active:scale-95 cursor-pointer"
              >
                <Send className="size-4" strokeWidth={2} />
              </button>
            }
          />
        </form>
      </div>
    </AppShell>
  );
}

/* ==================== 3. Lịch sử ảnh (Lưới & Lịch tháng — vừa khít 100%) ==================== */
function HistoryPreviewScreen({
  onBack,
  onSelectPhoto,
}: {
  onBack: () => void;
  onSelectPhoto: () => void;
}) {
  const [mode, setMode] = useState<"grid" | "calendar">("calendar");
  const daysOfWeek = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  const totalDays = 31;

  return (
    <AppShell disableTopSafe className="justify-between gap-2 pt-1">
      <div className="flex shrink-0 flex-col gap-2">
        <ScreenHeader
          title="Kỷ niệm của mình"
          onBack={onBack}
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

      {mode === "calendar" ? (
        <section className="flex min-h-0 flex-1 flex-col justify-center gap-2">
          <div className="flex shrink-0 items-center justify-between px-1">
            <IconButton
              label="Tháng trước"
              variant="ghost"
              icon={<ChevronLeft className="size-5" />}
            />
            <h2 className="text-body-sm font-bold text-text">Tháng 12, 2026</h2>
            <IconButton
              label="Tháng sau"
              variant="ghost"
              icon={<ChevronRight className="size-5" />}
            />
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {daysOfWeek.map((day) => (
              <span
                key={day}
                className="text-[11px] font-semibold text-text-muted"
              >
                {day}
              </span>
            ))}

            {/* 1 ô trống vì 1/12/2026 là Thứ 3 */}
            <div aria-hidden="true" />

            {Array.from({ length: totalDays }, (_, idx) => {
              const day = idx + 1;
              const entry = CALENDAR_PHOTO_MAP[day];
              return (
                <Thumbnail
                  key={day}
                  src={entry?.src}
                  alt={entry ? `Ảnh ngày ${day}/12` : undefined}
                  label={String(day)}
                  hasReaction={entry?.hasReaction}
                  onClick={entry ? onSelectPhoto : undefined}
                  className="max-h-11"
                />
              );
            })}
          </div>
        </section>
      ) : (
        <section className="flex min-h-0 flex-1 items-center">
          <div className="grid w-full grid-cols-3 gap-2">
            {SAMPLE_PHOTOS.map((photo) => (
              <Thumbnail
                key={photo.id}
                src={photo.src}
                alt={photo.caption}
                hasReaction={photo.hasReaction}
                onClick={onSelectPhoto}
              />
            ))}
          </div>
        </section>
      )}

      <div className="flex shrink-0 justify-center pt-1">
        <Button
          size="md"
          onClick={onBack}
          icon={<Camera className="size-4" strokeWidth={2} />}
        >
          Chụp ảnh
        </Button>
      </div>
    </AppShell>
  );
}

/* ==================== 4. Đếm ngày yêu (vừa khít 100%) ==================== */
const LOVE_START_ISO = "2025-12-16T00:00:00+07:00";
const INITIAL_NOW_ISO = "2026-12-16T08:42:17+07:00";

function CounterPreviewScreen({ onBack }: { onBack: () => void }) {
  const [nowMs, setNowMs] = useState<number>(() => Date.parse(INITIAL_NOW_ISO));

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs((prev) => prev + 1000);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const duration = calculateLoveDuration(
    new Date(LOVE_START_ISO),
    new Date(nowMs),
  );
  const nextMilestone = getNextMilestone(duration.totalDays);

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <AppShell disableTopSafe className="justify-between gap-2 pt-1">
      <ScreenHeader title="Đếm ngày yêu" onBack={onBack} className="shrink-0 py-1" />

      <AvatarPair
        compact
        className="shrink-0"
        left={{
          name: "Minh Anh",
          meta: `22 • ${getZodiacSign(3, 5)}`,
        }}
        right={{
          name: "Quang Huy",
          meta: `24 • ${getZodiacSign(8, 12)}`,
        }}
      />

      {/* Trái tim glow + số ngày lớn */}
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <div className="relative flex size-44 flex-col items-center justify-center rounded-full border-2 border-love/60 bg-love-soft shadow-glow-love">
          <Heart
            className="mb-1 size-6 fill-love text-love"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span className="text-[52px] font-extrabold leading-none text-text tabular-nums">
            {duration.totalDays}
          </span>
          <span className="mt-1 text-caption font-semibold text-text-muted">
            ngày yêu nhau
          </span>
        </div>
      </div>

      {/* 6 ô đếm chi tiết */}
      <div className="grid shrink-0 grid-cols-3 gap-2">
        <StatCard value={duration.years} label="năm" />
        <StatCard value={duration.months} label="tháng" />
        <StatCard value={duration.days} label="ngày" />
        <StatCard value={pad(duration.hours)} label="giờ" />
        <StatCard value={pad(duration.minutes)} label="phút" />
        <StatCard value={pad(duration.seconds)} label="giây" />
      </div>

      {/* Thẻ kỷ niệm tiếp theo */}
      <div className="flex shrink-0 flex-col gap-1.5">
        <div className="flex items-center justify-between gap-3 rounded-card border border-accent/40 bg-surface px-3.5 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
              <Calendar className="size-4" strokeWidth={2} />
            </span>
            <div>
              <p className="text-caption font-bold text-text">
                Kỷ niệm tiếp theo: {nextMilestone.label}
              </p>
              <p className="text-[11px] text-text-muted tabular-nums">
                Còn {nextMilestone.daysRemaining} ngày nữa
              </p>
            </div>
          </div>
          <Sparkles className="size-4 shrink-0 text-accent" strokeWidth={2} />
        </div>

        <p className="text-center text-[11px] text-text-subtle">
          Bắt đầu từ 16/12/2025
        </p>
      </div>
    </AppShell>
  );
}

/* ==================== 5. Onboarding / Link mời (vừa khít 100%) ==================== */
function OnboardingPreviewScreen() {
  const [copied, setCopied] = useState(false);
  const inviteUrl = "inlove.app/join/x7Kq9";

  const handleCopy = () => {
    setCopied(true);
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(`https://${inviteUrl}`);
    }
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <AppShell disableTopSafe className="justify-between gap-3 pt-3">
      <div className="flex shrink-0 flex-col items-center gap-2 text-center">
        <Pill tone="default">Đã đăng nhập bằng Google • Minh Anh</Pill>

        <div className="flex items-center gap-1.5">
          <span className="text-title-lg font-extrabold tracking-tight text-text">
            Inlove
          </span>
          <Heart className="size-6 fill-love text-love" strokeWidth={2} />
        </div>
      </div>

      {/* Minh họa 2 thẻ ảnh chồng nhau */}
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4">
        <div className="relative flex h-36 w-full items-center justify-center">
          <div className="size-28 -translate-x-6 -rotate-6 overflow-hidden rounded-card border border-border bg-surface shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/preview/coffee.svg"
              alt="Ảnh kỷ niệm 1"
              className="size-full object-cover"
            />
          </div>
          <div className="size-28 translate-x-6 rotate-6 overflow-hidden rounded-card border border-border bg-surface shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/preview/sunset.svg"
              alt="Ảnh kỷ niệm 2"
              className="size-full object-cover"
            />
          </div>
          <span className="absolute flex size-11 items-center justify-center rounded-full bg-love-soft border border-love/40 shadow-glow-love">
            <Heart className="size-5 fill-love text-love" strokeWidth={2} />
          </span>
        </div>

        <div className="space-y-1 text-center">
          <h1 className="text-title font-bold text-text">
            Kết nối với người ấy
          </h1>
          <p className="text-body-sm text-text-muted">
            Gửi link này cho người yêu của bạn. Link chỉ dùng được đúng 1 lần.
          </p>
        </div>

        {/* Hộp link mời */}
        <div className="flex w-full items-center justify-between gap-2 rounded-full border border-border bg-surface py-1.5 pr-1.5 pl-4">
          <span className="truncate text-body-sm font-medium text-text">
            {inviteUrl}
          </span>
          <IconButton
            label={copied ? "Đã sao chép link" : "Sao chép link mời"}
            onClick={handleCopy}
            variant="surface"
            icon={
              copied ? (
                <Check className="size-5 text-success" strokeWidth={2} />
              ) : (
                <Copy className="size-5" strokeWidth={2} />
              )
            }
          />
        </div>
      </div>

      <div className="flex shrink-0 flex-col gap-2">
        <Button
          size="lg"
          fullWidth
          onClick={handleCopy}
          icon={<Share2 className="size-5" strokeWidth={2} />}
        >
          {copied ? "Đã sao chép link" : "Chia sẻ link"}
        </Button>
        <Button variant="ghost" fullWidth>
          Tạo link mới
        </Button>
      </div>
    </AppShell>
  );
}

/* ==================== UI Kit Showcase ==================== */
function UiKitPreviewScreen() {
  return (
    <AppShell disableTopSafe className="justify-between gap-3 pt-3">
      <h1 className="shrink-0 text-title text-text">Inlove UI Kit</h1>

      <section className="space-y-2">
        <h2 className="text-caption font-bold text-text-muted">Nút bấm</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary">Chính</Button>
          <Button variant="secondary">Phụ</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Xóa</Button>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-caption font-bold text-text-muted">
          Pill &amp; Reaction Icons (không emoji)
        </h2>
        <div className="flex flex-wrap gap-2">
          <Pill tone="default">Mặc định</Pill>
          <Pill
            tone="love"
            icon={<Heart className="size-3.5 fill-love text-love" />}
          >
            365 ngày
          </Pill>
          <Pill tone="accent">Mới</Pill>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-caption font-bold text-text-muted">
          Loading &amp; Trạng thái trống
        </h2>
        <Skeleton shape="line" className="w-2/3" />
        <EmptyState
          icon={<Camera className="size-5" />}
          title="Chưa có ảnh nào"
          description="Chụp bức ảnh đầu tiên gửi cho người ấy nhé."
          className="py-5"
        />
      </section>
    </AppShell>
  );
}
