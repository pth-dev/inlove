"use client";

import { useState } from "react";
import {
  resolveReactionAsset,
  type ReactionKey,
} from "@/features/locket/lib/reactions";
import { cn } from "@/lib/utils/cn";

export interface ReactionIconProps {
  reactionKey: ReactionKey;
  className?: string;
}

export function ReactionIcon({ reactionKey, className }: ReactionIconProps) {
  const asset = resolveReactionAsset(reactionKey);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === asset.imageSrc;

  if (failed && asset.fallbackEmoji) {
    return (
      <span
        role="img"
        aria-label={asset.label}
        style={{
          fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", sans-serif',
        }}
        className={cn(
          "pointer-events-none inline-flex size-7 select-none items-center justify-center text-2xl leading-none",
          className,
        )}
      >
        {asset.fallbackEmoji}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={asset.imageSrc}
      alt={asset.label}
      draggable={false}
      loading="lazy"
      onError={() => setFailedSrc(asset.imageSrc)}
      className={cn(
        "pointer-events-none size-7 select-none object-contain drop-shadow-sm",
        className,
      )}
    />
  );
}
