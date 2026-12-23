import { applyFilterToCanvas, type CameraFilterId } from "./filters";

export type ZoomLevel = "0.5x" | "1x" | "2x";

export interface CompressedImageResult {
  blob: Blob;
  contentType: "image/webp" | "image/jpeg";
  extension: "webp" | "jpg";
  previewUrl: string;
}

/**
 * Quy đổi mức zoom hiển thị (.5x / 1x / 2x) sang hệ số crop số đồng nhất
 * giữa <video> preview và ảnh/video xuất ra khi thiết bị không có zoom phần cứng.
 * - .5x -> 1.0x (toàn cảm biến không crop — góc rộng nhất)
 * - 1x  -> 1.25x (khung chân dung chuẩn)
 * - 2x  -> 2.2x (cận cảnh)
 */
export function getDigitalZoomScale(
  level: ZoomLevel,
  hardwareZoomActive = false,
): number {
  if (hardwareZoomActive) return 1;
  if (level === "0.5x") return 1;
  if (level === "2x") return 2.2;
  return 1.25;
}

export function getTargetHardwareZoom(
  level: ZoomLevel,
  min: number,
  max: number,
): number {
  const desired = level === "0.5x" ? 0.5 : level === "2x" ? 2 : 1;
  return Math.min(max, Math.max(min, desired));
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: "image/webp" | "image/jpeg",
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

export async function encodeCanvas(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<CompressedImageResult> {
  const webpBlob = await canvasToBlob(canvas, "image/webp", quality);
  if (webpBlob && webpBlob.type === "image/webp" && webpBlob.size > 0) {
    return {
      blob: webpBlob,
      contentType: "image/webp",
      extension: "webp",
      previewUrl: URL.createObjectURL(webpBlob),
    };
  }

  const jpegBlob = await canvasToBlob(canvas, "image/jpeg", quality);
  if (!jpegBlob) {
    throw new Error("Không thể nén ảnh trên thiết bị này.");
  }

  return {
    blob: jpegBlob,
    contentType: "image/jpeg",
    extension: "jpg",
    previewUrl: URL.createObjectURL(jpegBlob),
  };
}

/**
 * Vẽ 1 khung hình vuông 1:1 từ <video> lên <canvas> (áp dụng mirror + zoomScale).
 */
export function drawVideoSquareFrame(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  targetSize: number,
  options?: { mirror?: boolean; zoomScale?: number },
): boolean {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return false;

  const zoomScale = Math.max(1, options?.zoomScale ?? 1);
  const baseSide = Math.min(vw, vh);
  const cropSide = baseSide / zoomScale;
  const sx = (vw - cropSide) / 2;
  const sy = (vh - cropSide) / 2;

  ctx.save();
  if (options?.mirror) {
    ctx.translate(targetSize, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, sx, sy, cropSide, cropSide, 0, 0, targetSize, targetSize);
  ctx.restore();
  return true;
}

/**
 * Chụp 1 khung hình vuông 1:1 từ thẻ <video> (có lật gương nếu cam trước) và nén WebP.
 */
export async function captureVideoSquare(
  video: HTMLVideoElement,
  options?: {
    mirror?: boolean;
    zoom?: number;
    maxSize?: number;
    quality?: number;
    filterId?: CameraFilterId;
  },
): Promise<CompressedImageResult> {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) {
    throw new Error("Camera chưa sẵn sàng.");
  }

  const zoomScale = Math.max(1, options?.zoom ?? 1);
  const maxSize = options?.maxSize ?? 1080;
  const quality = options?.quality ?? 0.82;

  const baseSide = Math.min(vw, vh);
  const cropSide = baseSide / zoomScale;
  const targetSize = Math.min(maxSize, Math.round(cropSide));

  const canvas = document.createElement("canvas");
  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Trình duyệt không hỗ trợ xử lý ảnh.");
  }

  drawVideoSquareFrame(ctx, video, targetSize, {
    mirror: options?.mirror,
    zoomScale,
  });

  if (options?.filterId && options.filterId !== "original") {
    applyFilterToCanvas(ctx, targetSize, targetSize, options.filterId);
  }

  return encodeCanvas(canvas, quality);
}

/**
 * Crop vuông 1:1 chính giữa và nén WebP từ file ảnh người dùng chọn / chụp native.
 */
export async function compressFileSquare(
  file: Blob,
  options?: { maxSize?: number; quality?: number; filterId?: CameraFilterId },
): Promise<CompressedImageResult> {
  const maxSize = options?.maxSize ?? 1080;
  const quality = options?.quality ?? 0.82;

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Không thể đọc file ảnh đã chọn."));
      el.src = bitmapUrl;
    });

    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const cropSide = Math.min(iw, ih);
    const sx = (iw - cropSide) / 2;
    const sy = (ih - cropSide) / 2;
    const targetSize = Math.min(maxSize, cropSide);

    const canvas = document.createElement("canvas");
    canvas.width = targetSize;
    canvas.height = targetSize;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Trình duyệt không hỗ trợ xử lý ảnh.");
    }

    ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, targetSize, targetSize);
    if (options?.filterId && options.filterId !== "original") {
      applyFilterToCanvas(ctx, targetSize, targetSize, options.filterId);
    }
    return await encodeCanvas(canvas, quality);
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
