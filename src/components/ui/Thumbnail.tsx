import { Heart } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface ThumbnailProps {
  src?: string | null;
  alt?: string;
  label?: string;
  hasReaction?: boolean;
  onClick?: () => void;
  className?: string;
}

export function Thumbnail({
  src,
  alt = "",
  label,
  hasReaction = false,
  onClick,
  className,
}: ThumbnailProps) {
  const interactive = Boolean(onClick);
  const Tag = interactive ? "button" : "div";

  return (
    <Tag
      type={interactive ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-thumb border border-line bg-surface text-ink-sec",
        interactive &&
          "cursor-pointer transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          className="size-full object-cover"
          loading="lazy"
        />
      ) : (
        <span className="text-caption font-medium tabular-nums">{label}</span>
      )}

      {src && label ? (
        <span className="absolute top-1 left-1 rounded-full bg-overlay px-1.5 py-0.5 text-[10px] font-semibold text-primary-fg tabular-nums">
          {label}
        </span>
      ) : null}

      {hasReaction ? (
        <span
          className="absolute right-1 bottom-1 flex size-4 items-center justify-center rounded-full bg-canvas/85"
          aria-label="Có cảm xúc"
        >
          <Heart className="size-2.5 fill-primary text-primary" strokeWidth={2} />
        </span>
      ) : null}
    </Tag>
  );
}
