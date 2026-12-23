export type CameraFilterId = "original" | "warm" | "film" | "clear" | "mono";

export interface CameraFilterDefinition {
  id: CameraFilterId;
  label: string;
  cssFilter: string;
}

export const CAMERA_FILTERS: readonly CameraFilterDefinition[] = [
  { id: "original", label: "Gốc", cssFilter: "none" },
  {
    id: "warm",
    label: "Ấm nắng",
    cssFilter: "sepia(0.18) saturate(1.14) contrast(1.03)",
  },
  {
    id: "film",
    label: "Phim 35mm",
    cssFilter: "contrast(1.08) saturate(0.86) sepia(0.12)",
  },
  {
    id: "clear",
    label: "Trong trẻo",
    cssFilter: "brightness(1.05) contrast(1.05) saturate(1.06)",
  },
  {
    id: "mono",
    label: "Đen trắng",
    cssFilter: "grayscale(1) contrast(1.12)",
  },
] as const;

export function getCameraFilter(id: CameraFilterId): CameraFilterDefinition {
  return (
    CAMERA_FILTERS.find((item) => item.id === id) ?? CAMERA_FILTERS[0]
  );
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

/**
 * Biến đổi pixel thuần JS dùng làm fallback cho iOS Safari WebKit cũ
 * (nơi CanvasRenderingContext2D.filter không có tác dụng).
 */
export function applyPixelFilter(
  data: Uint8ClampedArray,
  filterId: CameraFilterId,
): void {
  if (filterId === "original") return;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    if (filterId === "mono") {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const contrasted = (lum - 128) * 1.12 + 128;
      const v = clampByte(contrasted);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      continue;
    }

    if (filterId === "warm") {
      const sr = r * 1.07 + g * 0.05;
      const sg = g * 1.02 + r * 0.02;
      const sb = b * 0.9;
      r = (sr - 128) * 1.03 + 128;
      g = (sg - 128) * 1.03 + 128;
      b = (sb - 128) * 1.03 + 128;
    } else if (filterId === "film") {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * 0.86 + 6;
      g = lum + (g - lum) * 0.86 + 3;
      b = lum + (b - lum) * 0.86 - 5;
      r = (r - 128) * 1.08 + 128;
      g = (g - 128) * 1.08 + 128;
      b = (b - 128) * 1.08 + 128;
    } else if (filterId === "clear") {
      r = (r * 1.05 - 128) * 1.05 + 128;
      g = (g * 1.05 - 128) * 1.05 + 128;
      b = (b * 1.05 - 128) * 1.05 + 128;
    }

    data[i] = clampByte(r);
    data[i + 1] = clampByte(g);
    data[i + 2] = clampByte(b);
  }
}

export function applyFilterToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  filterId: CameraFilterId,
): void {
  if (filterId === "original") return;
  try {
    const imageData = ctx.getImageData(0, 0, width, height);
    applyPixelFilter(imageData.data, filterId);
    ctx.putImageData(imageData, 0, 0);
  } catch {
    // Bỏ qua nếu canvas bị hạn chế quyền đọc pixel
  }
}
