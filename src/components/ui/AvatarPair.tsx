import { LocketHeartIcon } from "@/components/icons/LocketIcons";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/utils/cn";

export interface AvatarPerson {
  name: string;
  src?: string | null;
  meta?: string;
}

export interface AvatarPairProps {
  left: AvatarPerson;
  right: AvatarPerson;
  animated?: boolean;
  compact?: boolean;
  className?: string;
}

export function AvatarPair({
  left,
  right,
  animated = true,
  compact = false,
  className,
}: AvatarPairProps) {
  const avatarSize = compact ? "lg" : "xl";

  return (
    <div className={cn("flex items-center justify-center gap-5", className)}>
      <div className="flex flex-col items-center gap-1 text-center">
        <Avatar src={left.src} name={left.name} size={avatarSize} ring="love" />
        <p className="text-body-sm font-bold text-text">{left.name}</p>
        {left.meta ? (
          <p className="text-caption text-text-muted">{left.meta}</p>
        ) : null}
      </div>

      <div
        className={cn(
          "flex size-9 items-center justify-center rounded-full bg-surface-2 text-love",
          animated && "animate-heartbeat",
        )}
        aria-hidden="true"
      >
        <LocketHeartIcon className="size-4" />
      </div>

      <div className="flex flex-col items-center gap-1 text-center">
        <Avatar
          src={right.src}
          name={right.name}
          size={avatarSize}
          ring="love"
        />
        <p className="text-body-sm font-bold text-text">{right.name}</p>
        {right.meta ? (
          <p className="text-caption text-text-muted">{right.meta}</p>
        ) : null}
      </div>
    </div>
  );
}
