export type ReactionKey = string;

export interface ReactionDefinition {
  key: ReactionKey;
  label: string;
  imageSrc: string;
}

export interface ResolvedReactionAsset {
  unified: string;
  imageSrc: string;
  fallbackEmoji: string;
  label: string;
}

const APPLE_CDN_BASE =
  "https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.1.2/img/apple/64";

const LEGACY_KEY_TO_UNIFIED: Record<string, string> = {
  heart: "2764-fe0f",
  sparkles: "1f60d",
  laugh: "1f602",
  flame: "1f525",
  star: "1f97a",
};

const LOCAL_APPLE_ASSETS: Record<string, { src: string; label: string }> = {
  "2764-fe0f": { src: "/reactions/heart.png", label: "Thả tim" },
  "2764": { src: "/reactions/heart.png", label: "Thả tim" },
  "1f60d": { src: "/reactions/heart-eyes.png", label: "Mê mẩn" },
  "1f602": { src: "/reactions/joy.png", label: "Haha" },
  "1f525": { src: "/reactions/fire.png", label: "Cháy quá" },
  "1f97a": { src: "/reactions/pleading.png", label: "Thương quá" },
};

export const DEFAULT_QUICK_REACTIONS: readonly string[] = [
  "2764-fe0f",
  "1f60d",
  "1f602",
  "1f525",
  "1f97a",
] as const;

export const REACTIONS: readonly ReactionDefinition[] =
  DEFAULT_QUICK_REACTIONS.map((unified) => {
    const local = LOCAL_APPLE_ASSETS[unified];
    return {
      key: unified,
      label: local?.label ?? "Cảm xúc",
      imageSrc: local?.src ?? `${APPLE_CDN_BASE}/${unified}.png`,
    };
  });

export function normalizeReactionKey(rawKey: string): string {
  const cleaned = rawKey.trim().toLowerCase();
  if (LEGACY_KEY_TO_UNIFIED[cleaned]) {
    return LEGACY_KEY_TO_UNIFIED[cleaned];
  }
  return cleaned || "2764-fe0f";
}

export function unifiedToEmojiChar(unified: string): string {
  try {
    const codePoints = unified
      .split("-")
      .map((hex) => Number.parseInt(hex, 16))
      .filter((n) => !Number.isNaN(n) && n > 0);
    if (codePoints.length === 0) return "";
    return String.fromCodePoint(...codePoints);
  } catch {
    return "";
  }
}

export function resolveReactionAsset(rawKey: string): ResolvedReactionAsset {
  const unified = normalizeReactionKey(rawKey);
  const local = LOCAL_APPLE_ASSETS[unified];

  return {
    unified,
    imageSrc: local ? local.src : `${APPLE_CDN_BASE}/${unified}.png`,
    fallbackEmoji: unifiedToEmojiChar(unified),
    label: local?.label ?? "Cảm xúc",
  };
}

export function getReactionByKey(key: ReactionKey): ReactionDefinition {
  const resolved = resolveReactionAsset(key);
  return {
    key: resolved.unified,
    label: resolved.label,
    imageSrc: resolved.imageSrc,
  };
}

const RECENT_STORAGE_KEY = "inlove.recent_reactions.v1";

export function mergeRecentReactions(
  current: readonly string[],
  nextUnified: string,
  limit = 5,
): string[] {
  const normalized = normalizeReactionKey(nextUnified);
  const filtered = current
    .map(normalizeReactionKey)
    .filter((k) => k !== normalized);
  return [normalized, ...filtered].slice(0, limit);
}

export function loadRecentReactions(): string[] {
  if (typeof window === "undefined") {
    return [...DEFAULT_QUICK_REACTIONS];
  }
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [...DEFAULT_QUICK_REACTIONS];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...DEFAULT_QUICK_REACTIONS];
    const valid = parsed
      .filter((x): x is string => typeof x === "string" && x.length > 0)
      .map(normalizeReactionKey);
    if (valid.length === 0) return [...DEFAULT_QUICK_REACTIONS];

    const merged = [...valid];
    for (const fallback of DEFAULT_QUICK_REACTIONS) {
      if (merged.length >= 5) break;
      if (!merged.includes(fallback)) merged.push(fallback);
    }
    return merged.slice(0, 5);
  } catch {
    return [...DEFAULT_QUICK_REACTIONS];
  }
}

export function saveRecentReactions(keys: readonly string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      RECENT_STORAGE_KEY,
      JSON.stringify(keys.slice(0, 5)),
    );
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
}
