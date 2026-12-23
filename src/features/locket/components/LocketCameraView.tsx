"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  Camera,
  Check,
  Image as ImageIcon,
  Pause,
  RefreshCw,
  Send,
  X,
  Zap,
} from "lucide-react";
import { IconButton } from "@/components/ui";
import {
  captureVideoSquare,
  compressFileSquare,
  getDigitalZoomScale,
  getTargetHardwareZoom,
  type CompressedImageResult,
  type ZoomLevel,
} from "@/lib/image/compress";
import {
  CAMERA_FILTERS,
  getCameraFilter,
  type CameraFilterId,
} from "@/lib/image/filters";
import {
  startLiveVideoRecorder,
  type LiveVideoRecorderHandle,
  type LiveVideoResult,
} from "@/lib/image/live-video";
import { cn } from "@/lib/utils/cn";

export type CameraMediaDraft =
  | { kind: "image"; image: CompressedImageResult }
  | { kind: "live_video"; live: LiveVideoResult };

const IDLE_SLEEP_MS = 20_000;
const LIVE_HOLD_DELAY_MS = 280;
const LIVE_MAX_DURATION_MS = 3000;
const RING_RADIUS = 34;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export interface LocketCameraViewProps {
  active: boolean;
  sending: boolean;
  sentNotice: boolean;
  errorMsg: string | null;
  onSendDraft: (draft: CameraMediaDraft, caption: string) => Promise<boolean>;
  onOpenMoments: () => void;
}

export function LocketCameraView({
  active,
  sending,
  sentNotice,
  errorMsg,
  onSendDraft,
  onOpenMoments,
}: LocketCameraViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCamInputRef = useRef<HTMLInputElement | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const recorderRef = useRef<LiveVideoRecorderHandle | null>(null);

  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment",
  );
  const [zoom, setZoom] = useState<ZoomLevel>("1x");
  const [hardwareZoomRange, setHardwareZoomRange] = useState<{
    min: number;
    max: number;
  } | null>(null);
  const [flashOn, setFlashOn] = useState(false);
  const [filterId, setFilterId] = useState<CameraFilterId>("original");
  const [cameraSleeping, setCameraSleeping] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [hintMsg, setHintMsg] = useState<string | null>(null);

  const [recordingLive, setRecordingLive] = useState(false);
  const [recordProgress, setRecordProgress] = useState(0);
  const [draft, setDraft] = useState<CameraMediaDraft | null>(null);
  const [caption, setCaption] = useState("");

  const activeFilter = getCameraFilter(filterId);
  const hardwareZoomActive = Boolean(
    hardwareZoomRange && hardwareZoomRange.min < 1,
  );
  const digitalZoomScale = getDigitalZoomScale(zoom, hardwareZoomActive);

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

  const resetIdleTimer = useCallback(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    if (!active || draft || cameraSleeping) return;
    idleTimerRef.current = window.setTimeout(() => {
      stopTracks();
      setCameraSleeping(true);
    }, IDLE_SLEEP_MS);
  }, [active, draft, cameraSleeping, stopTracks]);

  // Quản lý vòng đời MediaStream — ngắt ngay khi rời tab hoặc tạm nghỉ để tắt cục đỏ iOS
  useEffect(() => {
    if (!active || draft || cameraSleeping) {
      stopTracks();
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
            "Trình duyệt chưa hỗ trợ luồng camera trực tiếp. Chạm nút chụp để mở máy ảnh điện thoại.",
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
            "Không mở được camera trực tiếp. Chạm nút chụp để mở máy ảnh gốc hoặc chọn ảnh từ thư viện.",
          );
        }
      }
    }

    void startCamera();

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        stopTracks();
      } else if (!cancelled && !streamRef.current) {
        void startCamera();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", handleVisibility);
      stopTracks();
    };
  }, [active, draft, cameraSleeping, facingMode, stopTracks]);

  // Đặt lại bộ đếm tự nghỉ 20 giây khi có tương tác
  useEffect(() => {
    resetIdleTimer();
    return () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
    };
  }, [resetIdleTimer]);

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
      .catch(() => setHardwareZoomRange(null));
  }, [zoom, hardwareZoomActive, hardwareZoomRange]);

  // Thu hồi Blob URL khi hủy draft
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

  const showHint = (text: string) => {
    setHintMsg(text);
    window.setTimeout(() => {
      setHintMsg((prev) => (prev === text ? null : prev));
    }, 3200);
  };

  const handleSelectZoom = (next: ZoomLevel) => {
    resetIdleTimer();
    if (next === "0.5x" && !hardwareZoomActive && facingMode === "environment") {
      // Cách 1 PWA: Mở trực tiếp Camera gốc iOS để chụp bằng ống kính Ultra-Wide 0.5x thật
      stopTracks();
      setCameraSleeping(true);
      showHint("Đang mở Camera gốc để chụp góc siêu rộng 0.5x.");
      nativeCamInputRef.current?.click();
      return;
    }
    setZoom(next);
  };

  const handleToggleFlash = async () => {
    resetIdleTimer();
    const next = !flashOn;
    setFlashOn(next);
    const track = streamRef.current?.getVideoTracks()[0];
    if (track && typeof track.applyConstraints === "function") {
      try {
        await track.applyConstraints({
          advanced: [{ torch: next } as MediaTrackConstraintSet],
        });
      } catch {
        // Không phải thiết bị nào cũng hỗ trợ torch trên web
      }
    }
  };

  const handleCapturePhoto = async () => {
    resetIdleTimer();
    if (cameraSleeping) {
      setCameraSleeping(false);
      return;
    }
    if (!videoRef.current || !cameraReady) {
      nativeCamInputRef.current?.click();
      return;
    }

    try {
      const captured = await captureVideoSquare(videoRef.current, {
        mirror: facingMode === "user",
        zoom: digitalZoomScale,
        filterId,
      });
      setDraft({ kind: "image", image: captured });
    } catch {
      nativeCamInputRef.current?.click();
    }
  };

  const handleShutterDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    resetIdleTimer();
    if (cameraSleeping) {
      setCameraSleeping(false);
      return;
    }
    if (!videoRef.current || !cameraReady) {
      nativeCamInputRef.current?.click();
      return;
    }

    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      if (!videoRef.current) return;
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
          }
        },
      });
      if (handle) {
        recorderRef.current = handle;
        setRecordingLive(true);
        setRecordProgress(0);
      }
    }, LIVE_HOLD_DELAY_MS);
  };

  const handleShutterUp = async () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
      await handleCapturePhoto();
      return;
    }

    if (recorderRef.current) {
      const handle = recorderRef.current;
      recorderRef.current = null;
      setRecordingLive(false);
      setRecordProgress(0);
      const result = await handle.stop();
      if (result) {
        setDraft({ kind: "live_video", live: result });
      }
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const compressed = await compressFileSquare(file, { filterId });
      setDraft({ kind: "image", image: compressed });
    } catch {
      showHint("Không đọc được tệp ảnh đã chọn.");
    }
  };

  const handleSend = async () => {
    if (!draft || sending) return;
    const ok = await onSendDraft(draft, caption.trim());
    if (ok) {
      setDraft(null);
      setCaption("");
      setCameraSleeping(false);
    }
  };

  return (
    <div
      className="flex h-full min-h-0 flex-col justify-between gap-2.5"
      onPointerDown={resetIdleTimer}
    >
      {/* Hidden native inputs: Thư viện & Camera gốc 0.5x */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleFileChange(e)}
      />
      <input
        ref={nativeCamInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => void handleFileChange(e)}
      />

      {/* Khung ngắm vuông 1:1 bo góc 38px */}
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <div className="relative aspect-square w-full max-w-[min(100%,46dvh)] overflow-hidden rounded-frame border border-line bg-surface">
          {draft ? (
            draft.kind === "live_video" ? (
              <video
                src={draft.live.videoPreviewUrl}
                poster={draft.live.poster.previewUrl}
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
                src={draft.image.previewUrl}
                alt="Xem trước ảnh vừa chụp"
                className="size-full object-cover"
              />
            )
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                suppressHydrationWarning
                style={{
                  transform: `${facingMode === "user" ? "scaleX(-1) " : ""}scale(${digitalZoomScale})`,
                  filter: activeFilter.cssFilter,
                }}
                className={cn(
                  "size-full object-cover transition-transform duration-150",
                  (!cameraReady || cameraSleeping) && "opacity-0",
                )}
              />

              {/* Lớp phủ khi Camera tạm nghỉ (tắt cục đỏ iOS) hoặc chưa sẵn sàng */}
              {cameraSleeping ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface p-6 text-center">
                  <span className="flex size-12 items-center justify-center rounded-full border border-line bg-surface-high text-secondary">
                    <Camera className="size-5" strokeWidth={2} />
                  </span>
                  <div className="space-y-1">
                    <p className="text-body-sm font-semibold text-ink">
                      Ống ngắm đang tạm nghỉ
                    </p>
                    <p className="text-caption text-ink-sec">
                      Đã ngắt luồng camera để tắt chấm đỏ trên thanh trạng thái
                      và tiết kiệm pin.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCameraSleeping(false)}
                    className="min-h-11 rounded-full bg-primary px-5 text-body-sm font-semibold text-primary-fg transition-transform active:scale-95 cursor-pointer"
                  >
                    Mở lại ống ngắm
                  </button>
                </div>
              ) : cameraError ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface p-6 text-center">
                  <p className="text-body-sm text-ink-sec">{cameraError}</p>
                  <button
                    type="button"
                    onClick={() => nativeCamInputRef.current?.click()}
                    className="min-h-11 rounded-full bg-primary px-5 text-body-sm font-semibold text-primary-fg cursor-pointer"
                  >
                    Mở máy ảnh điện thoại
                  </button>
                </div>
              ) : null}

              {/* Điều khiển góc trên khung ngắm: Flash/Tạm nghỉ & .5x / 1x / 2x */}
              {!cameraSleeping ? (
                <div className="absolute inset-x-3.5 top-3.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <IconButton
                      label={flashOn ? "Tắt đèn flash" : "Bật đèn flash"}
                      variant={flashOn ? "love" : "overlay"}
                      onClick={() => void handleToggleFlash()}
                      icon={<Zap className="size-4" strokeWidth={2} />}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        stopTracks();
                        setCameraSleeping(true);
                      }}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-overlay px-3 text-caption font-medium text-primary-fg backdrop-blur-md transition-transform active:scale-95 cursor-pointer"
                    >
                      <Pause className="size-3.5" strokeWidth={2} />
                      <span>Nghỉ cam</span>
                    </button>
                  </div>

                  <div
                    role="group"
                    aria-label="Chọn ống kính"
                    className="flex items-center gap-0.5 rounded-full bg-overlay p-1 backdrop-blur-md"
                  >
                    {(["0.5x", "1x", "2x"] as const).map((lvl) => {
                      const selected = zoom === lvl;
                      return (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => handleSelectZoom(lvl)}
                          className={cn(
                            "flex h-7 min-w-8 items-center justify-center rounded-full px-1.5 text-caption font-semibold transition-colors cursor-pointer",
                            selected
                              ? "bg-primary-fg text-canvas"
                              : "text-primary-fg/80 hover:text-primary-fg",
                          )}
                        >
                          {lvl === "0.5x" ? ".5x" : lvl}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </>
          )}

          {/* Pill caption bán trong suốt trực tiếp trên ảnh (khi đang xem trước hoặc chuẩn bị chụp) */}
          {draft ? (
            <div className="absolute inset-x-4 bottom-4 flex justify-center">
              <input
                type="text"
                maxLength={140}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Thêm lời nhắn ngắn..."
                className="w-full max-w-[280px] rounded-full border border-primary-fg/20 bg-overlay px-4 py-2 text-center text-body-sm font-medium text-primary-fg placeholder:text-primary-fg/75 backdrop-blur-md focus:outline-none"
              />
            </div>
          ) : null}

          {sentNotice ? (
            <div className="absolute inset-x-4 top-16 flex justify-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-online px-3.5 py-1.5 text-caption font-semibold text-primary-fg">
                <Check className="size-3.5" strokeWidth={2.5} />
                <span>Đã gửi cho người ấy</span>
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Thông báo gọn (nếu có) */}
      {hintMsg || errorMsg ? (
        <p className="shrink-0 text-center text-caption font-medium text-secondary">
          {errorMsg ?? hintMsg}
        </p>
      ) : null}

      {/* Thanh Filter ngang 1 dòng */}
      {!draft ? (
        <div
          role="radiogroup"
          aria-label="Bộ lọc màu máy ảnh"
          className="no-scrollbar flex shrink-0 items-center justify-center gap-1.5 overflow-x-auto py-0.5"
        >
          {CAMERA_FILTERS.map((f) => {
            const activeChip = f.id === filterId;
            return (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={activeChip}
                onClick={() => {
                  resetIdleTimer();
                  setFilterId(f.id);
                }}
                className={cn(
                  "min-h-8 shrink-0 rounded-full border px-3 text-caption font-semibold transition-colors cursor-pointer select-none",
                  activeChip
                    ? "border-primary bg-primary text-primary-fg"
                    : "border-line bg-surface-high text-ink-sec hover:text-ink",
                )}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Hàng nút chụp 3 cột: Thư viện | Vòng vàng mật ong lõi trắng | Đổi camera */}
      {draft ? (
        <div className="grid shrink-0 grid-cols-3 items-center justify-items-center py-1">
          <IconButton
            label="Chụp lại"
            size="lg"
            onClick={() => {
              setDraft(null);
              setCaption("");
            }}
            icon={<X className="size-6" strokeWidth={2} />}
          />

          <button
            type="button"
            disabled={sending}
            onClick={() => void handleSend()}
            aria-label="Gửi ảnh ngay"
            className="flex size-20 touch-manipulation items-center justify-center rounded-full bg-primary text-primary-fg transition-transform active:scale-92 disabled:opacity-60 cursor-pointer"
          >
            <Send className="size-7" strokeWidth={2} />
          </button>

          <IconButton
            label="Xem khoảnh khắc"
            size="lg"
            onClick={onOpenMoments}
            icon={<ImageIcon className="size-5" strokeWidth={2} />}
          />
        </div>
      ) : (
        <div className="grid shrink-0 grid-cols-3 items-center justify-items-center py-1">
          <IconButton
            label="Chọn ảnh từ thư viện"
            size="lg"
            onClick={() => galleryInputRef.current?.click()}
            icon={<ImageIcon className="size-5" strokeWidth={2} />}
          />

          <button
            type="button"
            aria-label="Chụp ảnh hoặc giữ để quay Live 3 giây"
            onPointerDown={handleShutterDown}
            onPointerUp={() => void handleShutterUp()}
            onPointerCancel={() => {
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
            }}
            className="relative flex size-20 touch-manipulation items-center justify-center rounded-full border-4 border-secondary p-1.5 transition-transform active:scale-92 cursor-pointer select-none"
          >
            {recordingLive ? (
              <svg
                className="pointer-events-none absolute -inset-1 size-[80px] -rotate-90"
                viewBox="0 0 80 80"
              >
                <circle
                  cx="40"
                  cy="40"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="var(--brand-primary)"
                  strokeWidth="4"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={RING_CIRCUMFERENCE * (1 - recordProgress)}
                  strokeLinecap="round"
                />
              </svg>
            ) : null}
            <span
              className={cn(
                "block size-full rounded-full border border-line bg-primary-fg transition-transform",
                recordingLive && "scale-75 bg-primary",
              )}
            />
          </button>

          <IconButton
            label="Đổi camera trước sau"
            size="lg"
            onClick={() => {
              resetIdleTimer();
              setCameraSleeping(false);
              setFacingMode((prev) =>
                prev === "environment" ? "user" : "environment",
              );
              setZoom("1x");
            }}
            icon={<RefreshCw className="size-5" strokeWidth={2} />}
          />
        </div>
      )}
    </div>
  );
}
