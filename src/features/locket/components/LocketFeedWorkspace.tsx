"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type PanInfo,
} from "framer-motion";
import {
  Bookmark,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleDot,
  Heart,
  Home,
  Image as ImageIcon,
  LogOut,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Send,
  SmilePlus,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { AppShell, TopBar } from "@/components/layout";
import {
  Avatar,
  Button,
  EmptyState,
  IconButton,
  Input,
  PhotoFrame,
  Pill,
  SegmentedControl,
  Spinner,
  Thumbnail,
} from "@/components/ui";
import { signOutAction } from "@/features/couple/actions";
import {
  createPhotoRecordAction,
  deletePhotoAction,
  getSignedPhotoUrlAction,
  sendMessageAction,
  sendReactionAction,
} from "@/features/locket/actions";
import { AppleEmojiPickerSheet } from "@/features/locket/components/AppleEmojiPickerSheet";
import { CoupleChatSheet } from "@/features/locket/components/CoupleChatSheet";
import { ReactionIcon } from "@/features/locket/components/ReactionIcon";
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
import {
  LoveHubSheet,
  type LoveMemberProfile,
  type LoveMilestoneView,
} from "@/features/love/components/LoveHubSheet";
import { calculateLoveDuration } from "@/features/love/lib/love-math";
import {
  createMilestoneAction,
  deleteMilestoneAction,
} from "@/features/memories/actions";
import {
  captureVideoSquare,
  compressFileSquare,
  getDigitalZoomScale,
  getTargetHardwareZoom,
  type CompressedImageResult,
  type ZoomLevel,
} from "@/lib/image/compress";
import {
  startLiveVideoRecorder,
  type LiveVideoRecorderHandle,
  type LiveVideoResult,
} from "@/lib/image/live-video";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";
import { formatRelativeTimeVi } from "@/lib/utils/time";

const RAIN_PRESETS = [
  { left: 12, sway: -18, rotate: -16, size: 34, duration: 1.35 },
  { left: 26, sway: 22, rotate: 14, size: 42, duration: 1.5 },
  { left: 42, sway: -14, rotate: -10, size: 36, duration: 1.25 },
  { left: 58, sway: 20, rotate: 18, size: 44, duration: 1.45 },
  { left: 74, sway: -22, rotate: -14, size: 32, duration: 1.3 },
  { left: 86, sway: 14, rotate: 12, size: 38, duration: 1.4 },
  { left: 33, sway: -16, rotate: 10, size: 30, duration: 1.2 },
  { left: 66, sway: 18, rotate: -12, size: 40, duration: 1.55 },
] as const;
const DAYS_OF_WEEK = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;
const LIVE_HOLD_DELAY_MS = 280;
const LIVE_MAX_DURATION_MS = 3000;
const PROGRESS_RING_RADIUS = 38;
const PROGRESS_RING_CIRCUMFERENCE = 2 * Math.PI * PROGRESS_RING_RADIUS;

type MediaDraft =
  | { kind: "image"; image: CompressedImageResult }
  | { kind: "live_video"; live: LiveVideoResult };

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

interface HardwareZoomRange {
  min: number;
  max: number;
}

function createClientFileId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.getRandomValues === "function"
  ) {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface LocketFeedWorkspaceProps {
  coupleId: string;
  loveStartDate: string;
  serverNowIso: string;
  currentUser: LoveMemberProfile;
  partner: LoveMemberProfile;
  initialPhotos: LocketPhotoItem[];
  initialChatMessages: PhotoMessageItem[];
  initialMilestones: LoveMilestoneView[];
}

export function LocketFeedWorkspace({
  coupleId,
  loveStartDate: initialLoveStartDate,
  serverNowIso,
  currentUser: initialCurrentUser,
  partner: initialPartner,
  initialPhotos,
  initialChatMessages,
  initialMilestones,
}: LocketFeedWorkspaceProps) {
  const prefersReducedMotion = useReducedMotion();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCamInputRef = useRef<HTMLInputElement | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const recorderRef = useRef<LiveVideoRecorderHandle | null>(null);
  const showChatRef = useRef(false);

  const [photos, setPhotos] = useState<LocketPhotoItem[]>(initialPhotos);
  const [chatMessages, setChatMessages] =
    useState<PhotoMessageItem[]>(initialChatMessages);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [loveStartDate, setLoveStartDate] = useState(initialLoveStartDate);
  const [currentUser, setCurrentUser] =
    useState<LoveMemberProfile>(initialCurrentUser);
  const [partner, setPartner] = useState<LoveMemberProfile>(initialPartner);
  const [milestones, setMilestones] =
    useState<LoveMilestoneView[]>(initialMilestones);

  // Slide đang xem trong vùng giữa: 0 = Camera, 1..N = photos[index - 1]
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  // Camera & Zoom state
  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment",
  );
  const [zoom, setZoom] = useState<ZoomLevel>("1x");
  const [hardwareZoomRange, setHardwareZoomRange] =
    useState<HardwareZoomRange | null>(null);
  const [flashOn, setFlashOn] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Live Video recording state
  const [recordingLive, setRecordingLive] = useState(false);
  const [recordProgress, setRecordProgress] = useState(0);

  // Capture review state
  const [draft, setDraft] = useState<MediaDraft | null>(null);
  const [caption, setCaption] = useState("");
  const [sending, setSending] = useState(false);
  const [sentNotice, setSentNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Overlays (0ms, không reload)
  const [showHistoryOverlay, setShowHistoryOverlay] = useState(false);
  const [showChatOverlay, setShowChatOverlay] = useState(false);
  const [showLoveOverlay, setShowLoveOverlay] = useState(false);
  const [loveInitialTab, setLoveInitialTab] = useState<"counter" | "memories">(
    "counter",
  );
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Quick Save Memory Sheet từ 1 ảnh Locket (1 chạm)
  const [saveMemoryPhoto, setSaveMemoryPhoto] =
    useState<LocketPhotoItem | null>(null);
  const [saveMemoryTitle, setSaveMemoryTitle] = useState("");
  const [savingMemory, setSavingMemory] = useState(false);
  const [quickReactions, setQuickReactions] = useState<string[]>([
    ...DEFAULT_QUICK_REACTIONS,
  ]);
  const [historyMode, setHistoryMode] = useState<"calendar" | "grid">(
    "calendar",
  );
  const [calendarCursor, setCalendarCursor] = useState(() => {
    const base =
      initialPhotos.length > 0
        ? new Date(initialPhotos[0].createdAt)
        : new Date(serverNowIso);
    return { year: base.getFullYear(), month: base.getMonth() };
  });

  // Reaction rain & reply
  const [particles, setParticles] = useState<RainParticle[]>([]);
  const [replyText, setReplyText] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [deletingId, startDelete] = useTransition();

  useEffect(() => {
    showChatRef.current = showChatOverlay;
  }, [showChatOverlay]);

  const serverNowMs = useMemo(() => Date.parse(serverNowIso), [serverNowIso]);
  const loveDays = useMemo(
    () =>
      calculateLoveDuration(
        new Date(`${loveStartDate}T00:00:00`),
        new Date(serverNowIso),
      ).totalDays,
    [loveStartDate, serverNowIso],
  );

  const clampedSlideIndex = Math.min(activeSlideIndex, photos.length);
  const activePhoto: LocketPhotoItem | null =
    clampedSlideIndex >= 1 ? (photos[clampedSlideIndex - 1] ?? null) : null;
  const latestPhoto = photos[0] ?? null;

  const hardwareZoomActive = Boolean(
    hardwareZoomRange && hardwareZoomRange.min < 1,
  );
  const digitalZoomScale = getDigitalZoomScale(zoom, hardwareZoomActive);

  const spawnRain = useCallback(
    (key: ReactionKey) => {
      if (prefersReducedMotion) return;
      const baseId = Date.now() + Math.floor(Math.random() * 1000);
      const batch: RainParticle[] = RAIN_PRESETS.map((preset, idx) => ({
        id: baseId + idx,
        reaction: key,
        leftPercent: preset.left,
        sway: preset.sway,
        rotate: preset.rotate,
        size: preset.size,
        duration: preset.duration,
        delay: idx * 0.055,
      }));
      setParticles((prev) => [...prev, ...batch]);
      window.setTimeout(() => {
        setParticles((prev) =>
          prev.filter((p) => !batch.some((b) => b.id === p.id)),
        );
      }, 1850);
    },
    [prefersReducedMotion],
  );

  const stopTracks = useCallback(() => {
    if (recorderRef.current) {
      recorderRef.current.cancel();
      recorderRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  // Khởi động camera web khi đang ở Slide 0
  useEffect(() => {
    if (
      draft ||
      showHistoryOverlay ||
      showChatOverlay ||
      showLoveOverlay ||
      clampedSlideIndex !== 0
    ) {
      return;
    }

    let cancelled = false;

    async function startCamera() {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        if (!cancelled) {
          setCameraError(
            "Mở qua HTTP LAN nên trình duyệt không cấp quyền camera trực tiếp. Bấm nút chụp để mở máy ảnh điện thoại.",
          );
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1080 },
            height: { ideal: 1080 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const track = stream.getVideoTracks()[0];
        if (track && typeof track.getCapabilities === "function") {
          const caps = track.getCapabilities() as MediaTrackCapabilities & {
            zoom?: { min: number; max: number };
          };
          if (
            caps.zoom &&
            typeof caps.zoom.min === "number" &&
            typeof caps.zoom.max === "number"
          ) {
            setHardwareZoomRange({ min: caps.zoom.min, max: caps.zoom.max });
          } else {
            setHardwareZoomRange(null);
          }
        } else {
          setHardwareZoomRange(null);
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setCameraError(null);
        setCameraReady(true);
      } catch {
        if (!cancelled) {
          setCameraReady(false);
          setCameraError(
            "Không mở được camera trực tiếp. Bấm nút chụp để mở máy ảnh hoặc chọn ảnh.",
          );
        }
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      stopTracks();
    };
  }, [
    facingMode,
    draft,
    showHistoryOverlay,
    showChatOverlay,
    showLoveOverlay,
    clampedSlideIndex,
    stopTracks,
  ]);

  // Áp dụng zoom phần cứng nếu thiết bị hỗ trợ góc rộng (< 1x)
  useEffect(() => {
    if (!hardwareZoomActive || !hardwareZoomRange || !streamRef.current) return;
    const track = streamRef.current.getVideoTracks()[0];
    if (!track || typeof track.applyConstraints !== "function") return;

    const target = getTargetHardwareZoom(
      zoom,
      hardwareZoomRange.min,
      hardwareZoomRange.max,
    );

    void track
      .applyConstraints({
        advanced: [{ zoom: target } as MediaTrackConstraintSet],
      })
      .catch(() => {
        setHardwareZoomRange(null);
      });
  }, [zoom, hardwareZoomActive, hardwareZoomRange]);

  useEffect(() => {
    return () => {
      if (!draft) return;
      if (draft.kind === "image") {
        URL.revokeObjectURL(draft.image.previewUrl);
      } else {
        URL.revokeObjectURL(draft.live.videoPreviewUrl);
        URL.revokeObjectURL(draft.live.poster.previewUrl);
      }
    };
  }, [draft]);

  // 1 kênh Realtime duy nhất cho toàn bộ couple
  useEffect(() => {
    let active = true;
    try {
      const supabase = createClient();
      const channel = supabase
        .channel(`couple-locket-${coupleId}`)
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
            userId?: string;
          };
          if (p?.reactionKey && p.userId !== currentUser.id) {
            spawnRain(p.reactionKey);
          }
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
          if (msg.userId !== currentUser.id && !showChatRef.current) {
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
          if (p?.loveStartDate) {
            setLoveStartDate(p.loveStartDate);
          }
        })
        .on("broadcast", { event: "profile_updated" }, ({ payload }) => {
          if (!active) return;
          const p = payload as {
            userId?: string;
            nickname?: string | null;
            birthday?: string | null;
            avatarUrl?: string | null;
          };
          if (p?.userId && p.userId === partner.id) {
            setPartner((prev) => ({
              ...prev,
              nickname: p.nickname ?? prev.nickname,
              displayName: p.nickname || prev.displayName,
              birthday: p.birthday !== undefined ? p.birthday : prev.birthday,
              avatarUrl:
                p.avatarUrl !== undefined ? p.avatarUrl : prev.avatarUrl,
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
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "photos",
            filter: `couple_id=eq.${coupleId}`,
          },
          async (payload) => {
            if (!active) return;
            const row = payload.new as {
              id: string;
              sender_id: string;
              image_path: string;
              media_type?: PhotoMediaType;
              video_path?: string | null;
              caption: string | null;
              created_at: string;
            };
            const res = await getSignedPhotoUrlAction(
              row.image_path,
              row.video_path ?? null,
            );
            if (!active || !res.signedUrl) return;
            const isPartner = row.sender_id === partner.id;
            const incoming: LocketPhotoItem = {
              id: row.id,
              coupleId,
              senderId: row.sender_id,
              senderName: isPartner
                ? partner.displayName
                : currentUser.displayName,
              senderAvatar: isPartner
                ? partner.avatarUrl
                : currentUser.avatarUrl,
              imagePath: row.image_path,
              signedUrl: res.signedUrl,
              mediaType:
                row.media_type === "live_video" && row.video_path
                  ? "live_video"
                  : "image",
              videoPath: row.video_path ?? null,
              signedVideoUrl: res.signedVideoUrl ?? null,
              caption: row.caption,
              createdAt: row.created_at,
              hasReaction: false,
              recentReactions: [],
            };
            setPhotos((prev) =>
              prev.some((item) => item.id === incoming.id)
                ? prev
                : [incoming, ...prev],
            );
          },
        )
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `couple_id=eq.${coupleId}`,
          },
          (payload) => {
            if (!active) return;
            const row = payload.new as {
              id: string;
              couple_id: string;
              photo_id: string | null;
              user_id: string;
              content: string;
              created_at: string;
            };
            const senderName =
              row.user_id === currentUser.id
                ? currentUser.displayName
                : partner.displayName;
            const item: PhotoMessageItem = {
              id: row.id,
              coupleId: row.couple_id,
              photoId: row.photo_id,
              userId: row.user_id,
              senderName,
              content: row.content,
              createdAt: row.created_at,
            };
            setChatMessages((prev) =>
              prev.some((m) => m.id === item.id) ? prev : [...prev, item],
            );
            if (row.user_id !== currentUser.id && !showChatRef.current) {
              setUnreadChatCount((c) => c + 1);
            }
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
  }, [coupleId, currentUser, partner, spawnRain]);

  const emitBroadcast = useCallback(
    async (event: string, payload: Record<string, unknown>) => {
      try {
        const supabase = createClient();
        const ch = supabase.channel(`couple-locket-${coupleId}`);
        await new Promise<void>((resolve) => {
          const timeout = window.setTimeout(resolve, 350);
          ch.subscribe((status) => {
            if (status === "SUBSCRIBED") {
              void ch
                .send({ type: "broadcast", event, payload })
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
    },
    [coupleId],
  );

  const openChat = () => {
    setShowHistoryOverlay(false);
    setShowChatOverlay(true);
    setUnreadChatCount(0);
  };

  const scrollToCamera = () => {
    setShowHistoryOverlay(false);
    setShowChatOverlay(false);
    setActiveSlideIndex(0);
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToPhotoIndex = (index: number) => {
    setShowHistoryOverlay(false);
    setShowChatOverlay(false);
    const el = scrollRef.current;
    if (!el) return;
    setActiveSlideIndex(index + 1);
    const targetTop = (index + 1) * el.clientHeight;
    el.scrollTo({ top: targetTop, behavior: "smooth" });
  };

  const handleViewportScroll = () => {
    const el = scrollRef.current;
    if (!el || el.clientHeight <= 0) return;
    const nextIdx = Math.round(el.scrollTop / el.clientHeight);
    const bounded = Math.max(0, Math.min(nextIdx, photos.length));
    if (bounded !== activeSlideIndex) {
      setActiveSlideIndex(bounded);
    }
  };

  const handleCaptureStill = async () => {
    setErrorMsg(null);
    if (!cameraReady || !videoRef.current) {
      nativeCamInputRef.current?.click();
      return;
    }
    try {
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(10);
      }
      const result = await captureVideoSquare(videoRef.current, {
        mirror: facingMode === "user",
        zoom: digitalZoomScale,
      });
      setDraft({ kind: "image", image: result });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Không thể chụp ảnh. Thử lại nhé.",
      );
    }
  };

  const handleShutterPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!cameraReady || !videoRef.current) {
      nativeCamInputRef.current?.click();
      return;
    }

    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
    }

    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      if (!videoRef.current) return;

      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(20);
      }

      const handle = startLiveVideoRecorder(videoRef.current, {
        mirror: facingMode === "user",
        zoomScale: digitalZoomScale,
        maxDurationMs: LIVE_MAX_DURATION_MS,
        onProgress: (ratio) => setRecordProgress(ratio),
        onAutoFinish: (result) => {
          recorderRef.current = null;
          setRecordingLive(false);
          setRecordProgress(0);
          if (result) {
            setDraft({ kind: "live_video", live: result });
          } else {
            setErrorMsg("Trình duyệt không hỗ trợ quay Live Video.");
          }
        },
      });

      if (!handle) {
        setErrorMsg(
          "Thiết bị không hỗ trợ quay Live Video — đang chụp ảnh tĩnh.",
        );
        void handleCaptureStill();
        return;
      }

      recorderRef.current = handle;
      setRecordingLive(true);
      setRecordProgress(0.02);
    }, LIVE_HOLD_DELAY_MS);
  };

  const handleShutterPointerUp = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
      void handleCaptureStill();
      return;
    }

    if (recorderRef.current) {
      const handle = recorderRef.current;
      recorderRef.current = null;
      void handle.stop();
    }
  };

  const handleShutterPointerCancel = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (recorderRef.current) {
      recorderRef.current.cancel();
      recorderRef.current = null;
      setRecordingLive(false);
      setRecordProgress(0);
    }
  };

  const handleFilePicked = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErrorMsg(null);
    try {
      const result = await compressFileSquare(file);
      setDraft({ kind: "image", image: result });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Không đọc được file ảnh.",
      );
    }
  };

  const handleSendDraft = async () => {
    if (!draft || sending) return;
    setSending(true);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const fileId = createClientFileId();

      const poster = draft.kind === "image" ? draft.image : draft.live.poster;
      const imagePath = `${coupleId}/${fileId}.${poster.extension}`;

      const { error: imgErr } = await supabase.storage
        .from("photos")
        .upload(imagePath, poster.blob, {
          contentType: poster.contentType,
          upsert: false,
        });

      if (imgErr) {
        setErrorMsg(imgErr.message);
        setSending(false);
        return;
      }

      let videoPath: string | null = null;
      if (draft.kind === "live_video") {
        videoPath = `${coupleId}/${fileId}.${draft.live.videoExtension}`;
        const { error: vidErr } = await supabase.storage
          .from("photos")
          .upload(videoPath, draft.live.videoBlob, {
            contentType: draft.live.videoContentType,
            upsert: false,
          });

        if (vidErr) {
          setErrorMsg(vidErr.message);
          setSending(false);
          return;
        }
      }

      const saved = await createPhotoRecordAction({
        imagePath,
        mediaType: draft.kind,
        videoPath,
        caption: caption.trim() || null,
      });

      if (saved.error || !saved.photoId) {
        setErrorMsg(saved.error ?? "Không thể lưu khoảnh khắc.");
        setSending(false);
        return;
      }

      const newPhoto: LocketPhotoItem = {
        id: saved.photoId,
        coupleId,
        senderId: currentUser.id,
        senderName: currentUser.displayName,
        senderAvatar: currentUser.avatarUrl,
        imagePath,
        signedUrl: saved.signedUrl ?? "",
        mediaType: draft.kind,
        videoPath,
        signedVideoUrl: saved.signedVideoUrl ?? null,
        caption: caption.trim() || null,
        createdAt: saved.createdAt ?? new Date().toISOString(),
        hasReaction: false,
        recentReactions: [],
      };

      setPhotos((prev) => [newPhoto, ...prev]);

      void emitBroadcast("new_photo", {
        id: newPhoto.id,
        senderId: currentUser.id,
        senderName: currentUser.displayName,
        senderAvatar: currentUser.avatarUrl,
        imagePath,
        mediaType: draft.kind,
        videoPath,
        caption: newPhoto.caption,
        createdAt: newPhoto.createdAt,
      });

      setDraft(null);
      setCaption("");
      setSending(false);
      setSentNotice(true);
      window.setTimeout(() => setSentNotice(false), 1800);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gửi thất bại. Thử lại nhé.",
      );
      setSending(false);
    }
  };

  const handleReact = async (photoId: string, rawKey: ReactionKey) => {
    const key = normalizeReactionKey(rawKey);
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(10);
    }
    spawnRain(key);

    // Cập nhật thanh nhanh 5 emoji theo lịch sử gần nhất
    const nextQuick = mergeRecentReactions(loadRecentReactions(), key, 5);
    setQuickReactions(nextQuick);
    saveRecentReactions(nextQuick);

    setPhotos((prev) =>
      prev.map((item) => {
        if (item.id !== photoId) return item;
        const nextList = [
          key,
          ...item.recentReactions.filter(
            (k) => normalizeReactionKey(k) !== key,
          ),
        ].slice(0, 5);
        return { ...item, hasReaction: true, recentReactions: nextList };
      }),
    );

    void sendReactionAction({ photoId, reactionKey: key });
    void emitBroadcast("reaction", {
      photoId,
      reactionKey: key,
      userId: currentUser.id,
    });
  };

  const sendChatMessage = async (
    content: string,
    photoId: string | null = null,
    openChatAfter = false,
  ) => {
    const text = content.trim();
    if (!text || sendingMessage) return;

    setSendingMessage(true);
    const res = await sendMessageAction({ photoId, content: text });
    setSendingMessage(false);

    if (res.id) {
      const msg: PhotoMessageItem = {
        id: res.id,
        coupleId,
        photoId,
        userId: currentUser.id,
        senderName: currentUser.displayName,
        content: text,
        createdAt: res.createdAt ?? new Date().toISOString(),
      };
      setChatMessages((prev) =>
        prev.some((m) => m.id === msg.id) ? prev : [...prev, msg],
      );
      void emitBroadcast("message", { ...msg });
      if (openChatAfter) {
        openChat();
      }
    }
  };

  const handleDeletePhoto = (photoId: string) => {
    startDelete(async () => {
      const res = await deletePhotoAction(photoId);
      if (res.ok) {
        setPhotos((prev) => prev.filter((p) => p.id !== photoId));
        void emitBroadcast("delete_photo", { photoId });
      }
    });
  };

  const photosByDay = useMemo(() => {
    const map = new Map<number, { photo: LocketPhotoItem; index: number }>();
    photos.forEach((photo, index) => {
      const d = new Date(photo.createdAt);
      if (
        d.getFullYear() === calendarCursor.year &&
        d.getMonth() === calendarCursor.month
      ) {
        const day = d.getDate();
        if (!map.has(day)) {
          map.set(day, { photo, index });
        }
      }
    });
    return map;
  }, [photos, calendarCursor.year, calendarCursor.month]);

  const daysInMonth = new Date(
    calendarCursor.year,
    calendarCursor.month + 1,
    0,
  ).getDate();
  const firstWeekday =
    (new Date(calendarCursor.year, calendarCursor.month, 1).getDay() + 6) % 7;

  const previewVideoTransform = useMemo(() => {
    const xSign = facingMode === "user" ? -1 : 1;
    return `scaleX(${xSign * digitalZoomScale}) scaleY(${digitalZoomScale})`;
  }, [facingMode, digitalZoomScale]);

  const isActivePhotoOwner = Boolean(
    activePhoto && activePhoto.senderId === currentUser.id,
  );
  const isActivePhotoSavedAsMemory = Boolean(
    activePhoto &&
      milestones.some((m) => m.coverPath === activePhoto.imagePath),
  );

  const handleOpenQuickSaveMemory = (photo: LocketPhotoItem) => {
    if (milestones.some((m) => m.coverPath === photo.imagePath)) {
      setLoveInitialTab("memories");
      setShowLoveOverlay(true);
      return;
    }
    setSaveMemoryPhoto(photo);
    setSaveMemoryTitle(photo.caption?.trim() || "Khoảnh khắc của hai đứa");
  };

  const handleConfirmQuickSaveMemory = async () => {
    if (!saveMemoryPhoto || savingMemory) return;
    const title = saveMemoryTitle.trim() || "Khoảnh khắc của hai đứa";
    setSavingMemory(true);
    const res = await createMilestoneAction({
      title,
      eventDate: saveMemoryPhoto.createdAt.slice(0, 10),
      coverPath: saveMemoryPhoto.imagePath,
      isRecurring: false,
    });
    setSavingMemory(false);
    if (res.milestone) {
      const created = res.milestone;
      setMilestones((prev) => [created, ...prev]);
      void emitBroadcast("milestone_added", { ...created });
      setSaveMemoryPhoto(null);
      setSaveMemoryTitle("");
    }
  };

  const handleHistoryDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    if (info.offset.y > 90 || info.velocity.y > 500) {
      setShowHistoryOverlay(false);
    }
  };

  return (
    <div className="fixed inset-0 h-dvh w-full overflow-hidden bg-bg text-text">
      {/* Input ẩn cho thư viện & máy ảnh gốc điện thoại */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleFilePicked}
        className="hidden"
      />
      <input
        ref={nativeCamInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFilePicked}
        className="hidden"
      />

      {/* Hiệu ứng mưa Apple iPhone Emoji quỹ đạo cong tự nhiên */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      >
        <AnimatePresence>
          {particles.map((particle) => (
            <motion.div
              key={particle.id}
              initial={{
                opacity: 0,
                y: "86vh",
                x: 0,
                rotate: 0,
                scale: 0.55,
              }}
              animate={{
                opacity: [0, 1, 1, 0],
                y: "12vh",
                x: [0, particle.sway, -particle.sway * 0.6],
                rotate: [0, particle.rotate, -particle.rotate * 0.5],
                scale: [0.55, 1.15, 1],
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: particle.duration,
                delay: particle.delay,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{
                left: `${particle.leftPercent}%`,
                width: particle.size,
                height: particle.size,
              }}
              className="absolute"
            >
              <ReactionIcon
                reactionKey={particle.reaction}
                className="size-full drop-shadow-md"
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* ================= PERSISTENT APP SHELL (3 TẦNG CỐ ĐỊNH) ================= */}
      <AppShell className="justify-between gap-1.5 px-3">
        {/* 1. FIXED TOP BAR — đứng yên 100%, không bao giờ trôi theo ảnh */}
        <TopBar
          className="shrink-0 py-1"
          left={
            activePhoto ? (
              <IconButton
                label="Về camera"
                onClick={scrollToCamera}
                icon={<ChevronUp className="size-6" strokeWidth={2} />}
              />
            ) : (
              <IconButton
                label="Đăng xuất"
                onClick={() => void signOutAction()}
                icon={<LogOut className="size-5" strokeWidth={2} />}
              />
            )
          }
          center={
            activePhoto ? (
              <Pill tone="default">
                <span className="tabular-nums">
                  {clampedSlideIndex} / {photos.length}
                </span>
              </Pill>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setLoveInitialTab("counter");
                  setShowLoveOverlay(true);
                }}
                aria-label="Mở đếm ngày yêu và kỷ niệm"
                className="cursor-pointer transition-transform active:scale-95"
              >
                <Pill
                  tone="love"
                  icon={<Heart className="size-4 fill-love text-love" />}
                >
                  <span className="tabular-nums">{loveDays} ngày</span>
                </Pill>
              </button>
            )
          }
          right={
            activePhoto ? (
              <div className="flex items-center gap-1.5">
                <IconButton
                  label={
                    isActivePhotoSavedAsMemory
                      ? "Đã lưu vào Kỷ niệm — bấm để xem"
                      : "Lưu ảnh này làm Kỷ niệm"
                  }
                  onClick={() => handleOpenQuickSaveMemory(activePhoto)}
                  icon={
                    <Bookmark
                      className={cn(
                        "size-5 transition-colors",
                        isActivePhotoSavedAsMemory
                          ? "fill-accent text-accent"
                          : "text-text",
                      )}
                      strokeWidth={2}
                    />
                  }
                />
                {isActivePhotoOwner ? (
                  <IconButton
                    label="Xóa ảnh"
                    disabled={deletingId}
                    onClick={() => handleDeletePhoto(activePhoto.id)}
                    icon={
                      <Trash2 className="size-5 text-danger" strokeWidth={2} />
                    }
                  />
                ) : null}
              </div>
            ) : (
              <button
                type="button"
                onClick={() =>
                  latestPhoto
                    ? scrollToPhotoIndex(0)
                    : setShowHistoryOverlay(true)
                }
                aria-label={`Ảnh của ${partner.displayName}`}
                className="rounded-full transition-transform active:scale-95 cursor-pointer"
              >
                <Avatar
                  src={partner.avatarUrl}
                  name={partner.displayName}
                  size="md"
                  ring="love"
                />
              </button>
            )
          }
        />

        {/* 2. VÙNG GIỮA TRƯỢT DỌC SNAP — CHỈ CHỨA KHUNG ẢNH / CAMERA */}
        <div
          ref={scrollRef}
          onScroll={handleViewportScroll}
          className="no-scrollbar min-h-0 flex-1 snap-y snap-mandatory overflow-y-auto overscroll-none"
        >
          {/* Slide 0: Khung ngắm Camera / Capture Review */}
          <div className="flex h-full w-full shrink-0 snap-start flex-col items-center justify-center gap-2">
            <PhotoFrame
              src={draft?.kind === "image" ? draft.image.previewUrl : null}
              alt={draft ? "Xem lại khoảnh khắc" : "Khung ngắm camera"}
            >
              {!draft ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    suppressHydrationWarning
                    style={{ transform: previewVideoTransform }}
                    className={cn(
                      "absolute inset-0 size-full object-cover transition-transform duration-150",
                      !cameraReady && "opacity-0",
                    )}
                  />

                  {!cameraReady ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
                      <span className="flex size-14 items-center justify-center rounded-full bg-surface-2 text-text-muted">
                        <Camera className="size-7" strokeWidth={2} />
                      </span>
                      <p className="text-body-sm text-text-muted">
                        {cameraError ?? "Đang mở camera..."}
                      </p>
                      {cameraError ? (
                        <Button
                          size="md"
                          onClick={() => nativeCamInputRef.current?.click()}
                          icon={<Camera className="size-4" strokeWidth={2} />}
                        >
                          Mở máy ảnh điện thoại
                        </Button>
                      ) : null}
                    </div>
                  ) : null}

                  {/* Flash góc trên trái */}
                  <button
                    type="button"
                    aria-label={flashOn ? "Tắt đèn flash" : "Bật đèn flash"}
                    onClick={() => setFlashOn((v) => !v)}
                    className={cn(
                      "absolute top-4 left-4 flex size-10 items-center justify-center rounded-full transition-colors cursor-pointer",
                      flashOn
                        ? "bg-accent text-accent-fg"
                        : "bg-overlay text-text backdrop-blur-sm",
                    )}
                  >
                    <Zap className="size-5" strokeWidth={2} />
                  </button>

                  {/* Badge LIVE khi đang ấn giữ quay */}
                  {recordingLive ? (
                    <div className="pointer-events-none absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-love px-3 py-1 text-caption font-bold text-text">
                      <CircleDot
                        className="size-3.5 animate-pulse"
                        strokeWidth={2.5}
                      />
                      <span>LIVE</span>
                    </div>
                  ) : null}

                  {/* Pill zoom .5x | 1x | 2x */}
                  {!recordingLive ? (
                    <div className="absolute inset-x-0 bottom-3.5 flex justify-center">
                      <div className="inline-flex items-center gap-1 rounded-full bg-overlay px-2 py-1 backdrop-blur-md">
                        {(["0.5x", "1x", "2x"] as const).map((level) => {
                          const active = zoom === level;
                          return (
                            <button
                              key={level}
                              type="button"
                              onClick={() => setZoom(level)}
                              className={cn(
                                "flex size-8 items-center justify-center rounded-full text-caption font-bold transition-colors cursor-pointer",
                                active
                                  ? "bg-text/20 text-text"
                                  : "text-text-muted hover:text-text",
                              )}
                            >
                              {level === "0.5x" ? ".5x" : level}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  {sentNotice ? (
                    <div className="pointer-events-none absolute inset-x-4 top-4 flex justify-center">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-overlay px-4 py-1.5 text-body-sm font-semibold text-success backdrop-blur-md">
                        <Check className="size-4" strokeWidth={2.5} />
                        Đã gửi cho {partner.displayName}
                      </span>
                    </div>
                  ) : null}
                </>
              ) : (
                <>
                  {draft.kind === "live_video" ? (
                    <>
                      <video
                        src={draft.live.videoPreviewUrl}
                        poster={draft.live.poster.previewUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="absolute inset-0 size-full object-cover"
                      />
                      <div className="pointer-events-none absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-overlay px-3 py-1 text-caption font-bold text-love backdrop-blur-md">
                        <CircleDot className="size-3.5" strokeWidth={2.5} />
                        <span>LIVE</span>
                      </div>
                    </>
                  ) : null}

                  <div className="absolute inset-x-4 bottom-4 flex justify-center">
                    <input
                      type="text"
                      maxLength={140}
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder="Thêm chú thích..."
                      disabled={sending}
                      className="w-full max-w-[290px] rounded-full bg-overlay px-4 py-2 text-center text-body-sm font-medium text-text placeholder:text-text-muted backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                  </div>
                </>
              )}
            </PhotoFrame>

            {errorMsg ? (
              <p className="text-center text-caption text-danger">{errorMsg}</p>
            ) : (
              <button
                type="button"
                onClick={() =>
                  latestPhoto
                    ? scrollToPhotoIndex(0)
                    : setShowHistoryOverlay(true)
                }
                className="inline-flex min-h-8 items-center gap-2 rounded-full px-3 text-body-sm font-semibold text-text transition-transform active:scale-95 cursor-pointer"
              >
                {latestPhoto?.signedUrl ? (
                  <span className="size-6 overflow-hidden rounded-md border border-border bg-surface-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={latestPhoto.signedUrl}
                      alt="Ảnh mới nhất"
                      className="size-full object-cover"
                    />
                  </span>
                ) : null}
                <span>{recordingLive ? "Đang quay Live..." : "Lịch sử"}</span>
                <ChevronDown
                  className="size-4 text-text-muted"
                  strokeWidth={2}
                />
              </button>
            )}
          </div>

          {/* Slides 1..N: CHỈ khung ảnh + 1 dòng nhỏ tên & thời gian ngay dưới ảnh */}
          {photos.map((photo) => {
            const relTime = formatRelativeTimeVi(photo.createdAt, serverNowMs);
            const isLive =
              photo.mediaType === "live_video" && Boolean(photo.signedVideoUrl);

            return (
              <div
                key={photo.id}
                className="flex h-full w-full shrink-0 snap-start flex-col items-center justify-center gap-2.5"
              >
                <PhotoFrame
                  src={isLive ? null : photo.signedUrl}
                  alt={photo.caption ?? `Ảnh từ ${photo.senderName}`}
                  caption={photo.caption}
                >
                  {isLive && photo.signedVideoUrl ? (
                    <>
                      <video
                        src={photo.signedVideoUrl}
                        poster={photo.signedUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="absolute inset-0 size-full object-cover"
                      />
                      <div className="pointer-events-none absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-overlay px-3 py-1 text-caption font-bold text-love backdrop-blur-md">
                        <CircleDot className="size-3.5" strokeWidth={2.5} />
                        <span>LIVE</span>
                      </div>
                    </>
                  ) : null}
                </PhotoFrame>

                {/* Metadata gọn gàng + dải Apple Emoji đã thả trên ảnh */}
                <div className="flex max-w-full items-center justify-center gap-2">
                  <Avatar
                    src={photo.senderAvatar}
                    name={photo.senderName}
                    size="sm"
                    ring="love"
                  />
                  <span className="truncate text-body-sm font-bold text-text">
                    {photo.senderName}
                  </span>
                  <span className="shrink-0 text-caption text-text-muted">
                    • {relTime}
                  </span>
                  {photo.recentReactions.length > 0 ? (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-border bg-surface px-2 py-0.5">
                      {photo.recentReactions.slice(0, 3).map((rKey) => (
                        <ReactionIcon
                          key={rKey}
                          reactionKey={rKey}
                          className="size-4"
                        />
                      ))}
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        {/* 3. FIXED BOTTOM CONTROLS — ĐỨNG YÊN 100%, chiều cao cố định không giật */}
        <div className="flex h-[176px] shrink-0 flex-col justify-between pt-1">
          {!activePhoto ? (
            /* Chế độ Camera / Capture Review */
            !draft ? (
              <div className="grid w-full flex-1 grid-cols-3 items-center justify-items-center">
                <button
                  type="button"
                  aria-label="Chọn ảnh từ thư viện"
                  disabled={recordingLive}
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex size-12 items-center justify-center rounded-full text-text transition-transform active:scale-90 disabled:opacity-40 cursor-pointer"
                >
                  <ImageIcon className="size-7" strokeWidth={2} />
                </button>

                <button
                  type="button"
                  aria-label="Chạm để chụp ảnh, ấn giữ để quay Live Video"
                  onPointerDown={handleShutterPointerDown}
                  onPointerUp={handleShutterPointerUp}
                  onPointerCancel={handleShutterPointerCancel}
                  onContextMenu={(e) => e.preventDefault()}
                  className={cn(
                    "relative flex size-20 touch-none items-center justify-center rounded-full transition-transform cursor-pointer select-none",
                    recordingLive ? "scale-110" : "active:scale-90",
                  )}
                >
                  <svg
                    viewBox="0 0 84 84"
                    className="pointer-events-none absolute inset-0 size-full -rotate-90"
                    aria-hidden="true"
                  >
                    <circle
                      cx="42"
                      cy="42"
                      r={PROGRESS_RING_RADIUS}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="4"
                      className={
                        recordingLive ? "text-surface-2" : "text-accent"
                      }
                    />
                    {recordingLive ? (
                      <circle
                        cx="42"
                        cy="42"
                        r={PROGRESS_RING_RADIUS}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeDasharray={PROGRESS_RING_CIRCUMFERENCE}
                        strokeDashoffset={
                          PROGRESS_RING_CIRCUMFERENCE * (1 - recordProgress)
                        }
                        className="text-love transition-[stroke-dashoffset] duration-75"
                      />
                    ) : null}
                  </svg>
                  <span
                    className={cn(
                      "rounded-full transition-all",
                      recordingLive
                        ? "size-12 bg-love"
                        : "size-[62px] bg-text shadow-glow-accent",
                    )}
                  />
                </button>

                <button
                  type="button"
                  aria-label="Đổi camera trước sau"
                  disabled={recordingLive}
                  onClick={() =>
                    setFacingMode((m) =>
                      m === "environment" ? "user" : "environment",
                    )
                  }
                  className="flex size-12 items-center justify-center rounded-full text-text transition-transform active:scale-90 disabled:opacity-40 cursor-pointer"
                >
                  <RefreshCw className="size-7" strokeWidth={2} />
                </button>
              </div>
            ) : (
              <div className="grid w-full flex-1 grid-cols-3 items-center justify-items-center">
                <button
                  type="button"
                  aria-label="Hủy"
                  disabled={sending}
                  onClick={() => {
                    setDraft(null);
                    setCaption("");
                    setErrorMsg(null);
                  }}
                  className="flex size-12 items-center justify-center rounded-full bg-surface text-text transition-transform active:scale-90 cursor-pointer"
                >
                  <X className="size-6" strokeWidth={2} />
                </button>

                <button
                  type="button"
                  aria-label="Gửi khoảnh khắc"
                  disabled={sending}
                  onClick={() => void handleSendDraft()}
                  className="flex size-20 items-center justify-center rounded-full bg-accent text-accent-fg shadow-glow-accent transition-transform active:scale-90 disabled:opacity-60 cursor-pointer"
                >
                  {sending ? (
                    <Spinner size="md" className="text-accent-fg" />
                  ) : (
                    <Send className="size-8" strokeWidth={2.2} />
                  )}
                </button>

                <button
                  type="button"
                  aria-label="Chụp lại"
                  disabled={sending}
                  onClick={() => {
                    setDraft(null);
                    setCaption("");
                  }}
                  className="flex size-12 items-center justify-center rounded-full bg-surface text-text transition-transform active:scale-90 cursor-pointer"
                >
                  <RotateCcw className="size-6" strokeWidth={2} />
                </button>
              </div>
            )
          ) : (
            /* Chế độ Xem ảnh — 5 Apple iPhone Emoji + Ô trả lời ĐỨNG YÊN 1 CHỖ */
            <div className="flex flex-1 flex-col justify-center gap-2">
              <div
                role="group"
                aria-label="Thả cảm xúc"
                className="flex items-center justify-between rounded-full border border-border bg-surface px-2 py-1"
              >
                {quickReactions.map((rKey) => (
                  <button
                    key={rKey}
                    type="button"
                    aria-label="Thả biểu tượng cảm xúc"
                    onClick={() => void handleReact(activePhoto.id, rKey)}
                    className="flex size-11 items-center justify-center rounded-full transition-transform hover:bg-surface-2 active:scale-125 cursor-pointer"
                  >
                    <ReactionIcon reactionKey={rKey} className="size-7" />
                  </button>
                ))}
                <button
                  type="button"
                  aria-label="Mở toàn bộ kho biểu tượng Apple"
                  onClick={() => setShowEmojiPicker(true)}
                  className="flex size-11 items-center justify-center rounded-full bg-surface-2 text-text-muted transition-transform hover:text-text active:scale-90 cursor-pointer"
                >
                  <SmilePlus className="size-5" strokeWidth={2} />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const text = replyText.trim();
                  if (!text) return;
                  setReplyText("");
                  void sendChatMessage(text, activePhoto.id, true);
                }}
              >
                <Input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Trả lời ${activePhoto.senderName}...`}
                  disabled={sendingMessage}
                  rightSlot={
                    <button
                      type="submit"
                      aria-label="Gửi trả lời vào khung trò chuyện"
                      disabled={sendingMessage || !replyText.trim()}
                      className="flex size-9 items-center justify-center rounded-full bg-accent text-accent-fg transition-transform active:scale-95 disabled:opacity-50 cursor-pointer"
                    >
                      <Send className="size-4" strokeWidth={2} />
                    </button>
                  }
                />
              </form>
            </div>
          )}

          {/* Thanh Dock 3 nút cố định luôn nằm đúng vị trí dưới cùng */}
          <div className="flex shrink-0 justify-center pt-1">
            <div className="inline-flex items-center gap-1 rounded-full border border-border bg-surface p-1">
              <button
                type="button"
                aria-label="Mở lịch và lưới ảnh"
                onClick={() => setShowHistoryOverlay(true)}
                className="flex h-10 w-16 items-center justify-center rounded-full text-text-muted hover:text-text cursor-pointer"
              >
                <Calendar className="size-5" strokeWidth={2} />
              </button>
              <button
                type="button"
                aria-label="Về camera chính"
                onClick={scrollToCamera}
                className={cn(
                  "flex h-10 w-16 items-center justify-center rounded-full transition-colors cursor-pointer",
                  !activePhoto
                    ? "bg-surface-2 text-text"
                    : "text-accent hover:bg-surface-2",
                )}
              >
                {activePhoto ? (
                  <Camera className="size-5" strokeWidth={2.2} />
                ) : (
                  <Home className="size-5" strokeWidth={2} />
                )}
              </button>
              <button
                type="button"
                aria-label="Mở khung trò chuyện"
                onClick={openChat}
                className="relative flex h-10 w-16 items-center justify-center rounded-full text-text-muted hover:text-text cursor-pointer"
              >
                <MessageCircle className="size-5" strokeWidth={2} />
                {unreadChatCount > 0 ? (
                  <span className="absolute top-2 right-4 size-2.5 rounded-full bg-love" />
                ) : null}
              </button>
            </div>
          </div>
        </div>
      </AppShell>

      {/* ================= OVERLAY LỊCH & LƯỚI (iOS SPRING + DRAG-TO-CLOSE) ================= */}
      <AnimatePresence>
        {showHistoryOverlay ? (
          <motion.div
            initial={{ opacity: 0, y: "100%" }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: "100%" }}
            transition={{
              type: "spring",
              stiffness: 340,
              damping: 34,
              mass: 0.9,
            }}
            className="fixed inset-0 z-40 h-dvh w-full overflow-hidden bg-bg"
          >
            <AppShell className="justify-between gap-2 px-3">
              <motion.div
                drag="y"
                dragConstraints={{ top: 0, bottom: 160 }}
                dragElastic={0.2}
                dragSnapToOrigin
                onDragEnd={handleHistoryDragEnd}
                className="flex shrink-0 flex-col gap-2"
              >
                <div className="flex justify-center pt-1 pb-0.5 cursor-grab active:cursor-grabbing">
                  <span className="h-1 w-10 rounded-full bg-text/25" />
                </div>
                <TopBar
                  className="py-0.5"
                  left={
                    <IconButton
                      label="Đóng lịch sử"
                      onClick={() => setShowHistoryOverlay(false)}
                      icon={<X className="size-5" strokeWidth={2} />}
                    />
                  }
                  center={
                    <h1 className="text-title text-text">Kỷ niệm của mình</h1>
                  }
                />

                <div className="flex justify-center">
                  <SegmentedControl
                    value={historyMode}
                    onChange={setHistoryMode}
                    options={[
                      { value: "grid", label: "Lưới" },
                      { value: "calendar", label: "Lịch" },
                    ]}
                  />
                </div>
              </motion.div>

              {photos.length === 0 ? (
                <div className="flex min-h-0 flex-1 items-center justify-center">
                  <EmptyState
                    icon={<Camera className="size-6" strokeWidth={2} />}
                    title="Chưa có bức ảnh nào"
                    description="Chụp khoảnh khắc đầu tiên gửi cho người ấy nhé."
                  />
                </div>
              ) : historyMode === "calendar" ? (
                <section className="flex min-h-0 flex-1 flex-col justify-center gap-2">
                  <div className="flex shrink-0 items-center justify-between px-1">
                    <IconButton
                      label="Tháng trước"
                      variant="ghost"
                      onClick={() =>
                        setCalendarCursor((prev) => {
                          const d = new Date(prev.year, prev.month - 1, 1);
                          return { year: d.getFullYear(), month: d.getMonth() };
                        })
                      }
                      icon={<ChevronLeft className="size-5" strokeWidth={2} />}
                    />
                    <h2 className="text-body-sm font-bold text-text tabular-nums">
                      Tháng {calendarCursor.month + 1}, {calendarCursor.year}
                    </h2>
                    <IconButton
                      label="Tháng sau"
                      variant="ghost"
                      onClick={() =>
                        setCalendarCursor((prev) => {
                          const d = new Date(prev.year, prev.month + 1, 1);
                          return { year: d.getFullYear(), month: d.getMonth() };
                        })
                      }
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
                      const entry = photosByDay.get(day);
                      return (
                        <Thumbnail
                          key={day}
                          src={entry?.photo.signedUrl}
                          alt={entry?.photo.caption ?? undefined}
                          label={String(day)}
                          hasReaction={entry?.photo.hasReaction}
                          onClick={
                            entry
                              ? () => scrollToPhotoIndex(entry.index)
                              : undefined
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
                    {photos.map((photo, index) => (
                      <Thumbnail
                        key={photo.id}
                        src={photo.signedUrl}
                        alt={photo.caption ?? `Ảnh từ ${photo.senderName}`}
                        hasReaction={photo.hasReaction}
                        onClick={() => scrollToPhotoIndex(index)}
                      />
                    ))}
                  </div>
                </section>
              )}

              <div className="flex shrink-0 justify-center pt-1">
                <Button
                  size="md"
                  onClick={scrollToCamera}
                  icon={<Camera className="size-4" strokeWidth={2} />}
                >
                  Chụp ảnh
                </Button>
              </div>
            </AppShell>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* ================= KHUNG TRÒ CHUYỆN REALTIME 1-1 ================= */}
      <AnimatePresence>
        {showChatOverlay ? (
          <CoupleChatSheet
            currentUser={currentUser}
            partner={partner}
            photos={photos}
            messages={chatMessages}
            serverNowMs={serverNowMs}
            sending={sendingMessage}
            onSendMessage={(content) => sendChatMessage(content, null, false)}
            onSelectPhoto={scrollToPhotoIndex}
            onClose={() => setShowChatOverlay(false)}
          />
        ) : null}
      </AnimatePresence>

      {/* ================= BẢNG CHỌN TOÀN BỘ APPLE EMOJI ================= */}
      <AnimatePresence>
        {showEmojiPicker && activePhoto ? (
          <AppleEmojiPickerSheet
            onSelect={(unified) => {
              setShowEmojiPicker(false);
              void handleReact(activePhoto.id, unified);
            }}
            onClose={() => setShowEmojiPicker(false)}
          />
        ) : null}
      </AnimatePresence>

      {/* ================= SHEET LƯU NHANH ẢNH LOCKET LÀM KỶ NIỆM (1 CHẠM) ================= */}
      <AnimatePresence>
        {saveMemoryPhoto ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setSaveMemoryPhoto(null)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-overlay backdrop-blur-xs"
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-app rounded-t-card bg-surface px-4 pt-3 pb-safe shadow-2xl"
            >
              <div className="mb-3 flex justify-center">
                <span className="h-1 w-10 rounded-full bg-text/20" />
              </div>

              <div className="flex items-center gap-3 pb-3">
                <span className="size-16 shrink-0 overflow-hidden rounded-thumb bg-surface-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={saveMemoryPhoto.signedUrl}
                    alt="Ảnh kỷ niệm"
                    className="size-full object-cover"
                  />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-body-sm font-bold text-text">
                    Lưu vào Kỷ niệm
                  </p>
                  <p className="text-caption text-text-muted">
                    Ảnh Locket này sẽ xuất hiện trong Scrapbook của hai bạn.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <Input
                  value={saveMemoryTitle}
                  onChange={(e) => setSaveMemoryTitle(e.target.value)}
                  maxLength={120}
                  placeholder="Đặt tên ngắn cho kỷ niệm..."
                />
                <Button
                  size="lg"
                  fullWidth
                  loading={savingMemory}
                  onClick={() => void handleConfirmQuickSaveMemory()}
                  icon={<Bookmark className="size-4" strokeWidth={2.2} />}
                >
                  Lưu kỷ niệm ngay
                </Button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* ================= ĐẾM NGÀY YÊU & KỶ NIỆM (INLOVE HUB) ================= */}
      <AnimatePresence>
        {showLoveOverlay ? (
          <LoveHubSheet
            coupleId={coupleId}
            loveStartDate={loveStartDate}
            serverNowIso={serverNowIso}
            currentUser={currentUser}
            partner={partner}
            milestones={milestones}
            locketPhotos={photos}
            initialTab={loveInitialTab}
            onLoveDateUpdated={(nextDate) => {
              setLoveStartDate(nextDate);
              void emitBroadcast("love_date_updated", {
                loveStartDate: nextDate,
              });
            }}
            onProfileUpdated={(patch) => {
              setCurrentUser((prev) => ({
                ...prev,
                nickname: patch.nickname,
                displayName: patch.nickname || prev.displayName,
                birthday: patch.birthday,
                avatarUrl:
                  patch.avatarUrl !== undefined
                    ? patch.avatarUrl
                    : prev.avatarUrl,
              }));
              void emitBroadcast("profile_updated", {
                userId: currentUser.id,
                nickname: patch.nickname,
                birthday: patch.birthday,
                avatarUrl: patch.avatarUrl,
              });
            }}
            onCreateMilestone={async (input) => {
              const res = await createMilestoneAction(input);
              if (res.milestone) {
                const created = res.milestone;
                setMilestones((prev) => [created, ...prev]);
                void emitBroadcast("milestone_added", { ...created });
              }
              return { error: res.error };
            }}
            onDeleteMilestone={async (id) => {
              const res = await deleteMilestoneAction(id);
              if (res.ok) {
                setMilestones((prev) => prev.filter((m) => m.id !== id));
                void emitBroadcast("milestone_deleted", { id });
              }
            }}
            onClose={() => setShowLoveOverlay(false)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
