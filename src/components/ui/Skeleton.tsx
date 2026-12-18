import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const skeletonVariants = cva("animate-pulse bg-surface-2", {
  variants: {
    shape: {
      photo: "aspect-square w-full rounded-photo",
      card: "h-24 w-full rounded-card",
      line: "h-4 w-full rounded-full",
      circle: "size-11 rounded-full",
    },
  },
  defaultVariants: {
    shape: "line",
  },
});

export interface SkeletonProps extends VariantProps<typeof skeletonVariants> {
  className?: string;
}

export function Skeleton({ shape, className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(skeletonVariants({ shape }), className)}
    />
  );
}
