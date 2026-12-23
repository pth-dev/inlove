import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export interface AppShellProps {
  children: ReactNode;
  className?: string;
  /** Khi đặt trong khung đã xử lý safe-area trên (vd trang preview), tắt pt-safe để tránh nhân đôi khoảng trống */
  disableTopSafe?: boolean;
}

export function AppShell({
  children,
  className,
  disableTopSafe = false,
}: AppShellProps) {
  return (
    <div
      className={cn(
        "mx-auto flex h-full w-full max-w-app flex-col overflow-hidden bg-canvas px-4 pb-safe text-ink",
        !disableTopSafe && "pt-safe",
        className,
      )}
    >
      {children}
    </div>
  );
}
