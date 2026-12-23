import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export interface PhotoFrameProps {
  src?: string | null;
  alt?: string;
  caption?: string | null;
  children?: ReactNode;
  className?: string;
}

export function PhotoFrame({
  src,
  alt = "",
  caption,
  children,
  className,
}: PhotoFrameProps) {
  return (
    <div
      className={cn(
        "relative aspect-square w-full max-w-[min(100%,48dvh)] shrink-0 overflow-hidden rounded-frame border border-line bg-surface",
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          className="absolute inset-0 size-full object-cover"
          draggable={false}
        />
      ) : null}

      {children}

      {caption ? (
        <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center">
          <span className="max-w-full truncate rounded-full bg-overlay px-4 py-1.5 text-body-sm font-medium text-primary-fg backdrop-blur-md">
            {caption}
          </span>
        </div>
      ) : null}
    </div>
  );
}
