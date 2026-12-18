import {
  drawVideoSquareFrame,
  encodeCanvas,
  type CompressedImageResult,
} from "./compress";

export interface LiveVideoResult {
  videoBlob: Blob;
  videoContentType: string;
  videoExtension: "mp4" | "webm";
  videoPreviewUrl: string;
  poster: CompressedImageResult;
  durationMs: number;
}

export interface LiveVideoRecorderHandle {
  stop: () => Promise<LiveVideoResult | null>;
  cancel: () => void;
}

function pickSupportedVideoMime(): {
  mimeType: string;
  extension: "mp4" | "webm";
} | null {
  if (typeof MediaRecorder === "undefined") return null;

  const candidates: Array<{ mimeType: string; extension: "mp4" | "webm" }> = [
    { mimeType: "video/mp4;codecs=avc1", extension: "mp4" },
    { mimeType: "video/mp4", extension: "mp4" },
    { mimeType: "video/webm;codecs=vp8", extension: "webm" },
    { mimeType: "video/webm", extension: "webm" },
  ];

  for (const c of candidates) {
    if (
      typeof MediaRecorder.isTypeSupported === "function" &&
      MediaRecorder.isTypeSupported(c.mimeType)
    ) {
      return c;
    }
  }

  return { mimeType: "", extension: "webm" };
}

/**
 * Quay 1 clip Live Video vuông 1:1 siêu nhẹ (540px, ~24fps, tối đa 3 giây, không âm thanh)
 * kèm ảnh bìa poster WebP — tối ưu dung lượng ~300–450KB giống Live Photo iPhone.
 */
export function startLiveVideoRecorder(
  video: HTMLVideoElement,
  options?: {
    mirror?: boolean;
    zoomScale?: number;
    maxDurationMs?: number;
    size?: number;
    onProgress?: (ratio: number) => void;
    onAutoFinish?: (result: LiveVideoResult | null) => void;
  },
): LiveVideoRecorderHandle | null {
  const mime = pickSupportedVideoMime();
  if (!mime || !video.videoWidth || !video.videoHeight) {
    return null;
  }

  const size = options?.size ?? 540;
  const maxDurationMs = options?.maxDurationMs ?? 3000;
  const mirror = options?.mirror ?? false;
  const zoomScale = options?.zoomScale ?? 1;

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx || typeof canvas.captureStream !== "function") {
    return null;
  }

  // Vẽ khung đầu tiên và chụp poster ngay lập tức
  drawVideoSquareFrame(ctx, video, size, { mirror, zoomScale });
  const posterPromise = encodeCanvas(canvas, 0.8);

  const canvasStream = canvas.captureStream(24);
  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond: 900_000,
    ...(mime.mimeType ? { mimeType: mime.mimeType } : {}),
  };

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(canvasStream, recorderOptions);
  } catch {
    canvasStream.getTracks().forEach((t) => t.stop());
    return null;
  }

  const chunks: Blob[] = [];
  const startedAt = performance.now();
  let rafId = 0;
  let stopped = false;
  let cancelled = false;

  let resolveStop: ((result: LiveVideoResult | null) => void) | null = null;
  const donePromise = new Promise<LiveVideoResult | null>((resolve) => {
    resolveStop = resolve;
  });

  const cleanup = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    canvasStream.getTracks().forEach((t) => t.stop());
  };

  const renderLoop = () => {
    if (stopped || cancelled) return;
    drawVideoSquareFrame(ctx, video, size, { mirror, zoomScale });
    const elapsed = performance.now() - startedAt;
    const ratio = Math.min(1, elapsed / maxDurationMs);
    options?.onProgress?.(ratio);

    if (elapsed >= maxDurationMs) {
      if (recorder.state === "recording") {
        stopped = true;
        recorder.stop();
      }
      return;
    }
    rafId = requestAnimationFrame(renderLoop);
  };

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  recorder.onstop = async () => {
    cleanup();
    if (cancelled || chunks.length === 0) {
      const poster = await posterPromise.catch(() => null);
      if (poster) URL.revokeObjectURL(poster.previewUrl);
      resolveStop?.(null);
      return;
    }

    try {
      const poster = await posterPromise;
      const contentType =
        recorder.mimeType || mime.mimeType || "video/webm";
      const videoExtension: "mp4" | "webm" = contentType.includes("mp4")
        ? "mp4"
        : "webm";
      const videoBlob = new Blob(chunks, { type: contentType });
      const result: LiveVideoResult = {
        videoBlob,
        videoContentType: contentType,
        videoExtension,
        videoPreviewUrl: URL.createObjectURL(videoBlob),
        poster,
        durationMs: Math.min(maxDurationMs, Math.round(performance.now() - startedAt)),
      };
      resolveStop?.(result);
      options?.onAutoFinish?.(result);
    } catch {
      resolveStop?.(null);
      options?.onAutoFinish?.(null);
    }
  };

  recorder.onerror = () => {
    cleanup();
    resolveStop?.(null);
  };

  recorder.start(150);
  rafId = requestAnimationFrame(renderLoop);

  return {
    stop: async () => {
      if (!stopped && recorder.state === "recording") {
        stopped = true;
        recorder.stop();
      }
      return donePromise;
    },
    cancel: () => {
      cancelled = true;
      stopped = true;
      if (recorder.state === "recording") {
        recorder.stop();
      } else {
        cleanup();
      }
    },
  };
}
