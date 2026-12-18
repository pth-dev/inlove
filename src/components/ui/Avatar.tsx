import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const avatarVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-2 font-bold text-text select-none",
  {
    variants: {
      size: {
        sm: "size-9 text-caption",
        md: "size-11 text-body-sm",
        lg: "size-16 text-title",
        xl: "size-20 text-title-lg",
      },
      ring: {
        none: "",
        love: "ring-2 ring-surface-2",
        accent: "ring-2 ring-accent",
      },
    },
    defaultVariants: {
      size: "md",
      ring: "none",
    },
  },
);

export interface AvatarProps extends VariantProps<typeof avatarVariants> {
  src?: string | null;
  name: string;
  className?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Avatar({ src, name, size, ring, className }: AvatarProps) {
  return (
    <span
      className={cn(avatarVariants({ size, ring }), className)}
      aria-label={name}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name}
          className="size-full object-cover"
          loading="lazy"
        />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </span>
  );
}
