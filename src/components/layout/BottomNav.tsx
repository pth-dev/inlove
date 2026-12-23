"use client";

import {
  BookOpenCheck,
  Camera,
  Heart,
  LayoutGrid,
  MessageCircle,
  SlidersHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type AppScreenId =
  | "camera"
  | "moments"
  | "inlove"
  | "journal"
  | "chat"
  | "space";

export interface BottomNavProps {
  activeScreen: AppScreenId;
  onChange: (screen: AppScreenId) => void;
  unreadChatCount?: number;
  className?: string;
}

const NAV_ITEMS: readonly {
  id: AppScreenId;
  label: string;
}[] = [
  { id: "camera", label: "Camera" },
  { id: "moments", label: "Khoảnh khắc" },
  { id: "inlove", label: "InLove" },
  { id: "journal", label: "Nhật ký" },
  { id: "chat", label: "Chat" },
  { id: "space", label: "Không gian" },
];

export function BottomNav({
  activeScreen,
  onChange,
  unreadChatCount = 0,
  className,
}: BottomNavProps) {
  return (
    <nav
      aria-label="Điều hướng chính"
      className={cn(
        "mx-auto grid w-full max-w-app shrink-0 grid-cols-6 items-center rounded-[26px] border border-line bg-nav px-1.5 py-1.5 backdrop-blur-md",
        className,
      )}
    >
      {NAV_ITEMS.map((item) => {
        const active = item.id === activeScreen;
        const isCamera = item.id === "camera";

        return (
          <button
            key={item.id}
            type="button"
            aria-label={item.label}
            aria-current={active ? "page" : undefined}
            onClick={() => onChange(item.id)}
            className={cn(
              "relative flex min-h-11 touch-manipulation flex-col items-center justify-center rounded-2xl transition-transform active:scale-95 cursor-pointer select-none",
              active ? "text-primary" : "text-ink-sec hover:text-ink",
            )}
          >
            {isCamera ? (
              <span
                className={cn(
                  "flex size-9 items-center justify-center rounded-full border-2 border-secondary transition-colors",
                  active ? "bg-secondary-soft text-secondary" : "text-ink-sec",
                )}
              >
                <Camera className="size-[18px]" strokeWidth={2} />
              </span>
            ) : item.id === "moments" ? (
              <LayoutGrid className="size-5" strokeWidth={active ? 2.2 : 1.9} />
            ) : item.id === "inlove" ? (
              <Heart
                className={cn("size-5", active && "fill-primary")}
                strokeWidth={active ? 2.2 : 1.9}
              />
            ) : item.id === "journal" ? (
              <BookOpenCheck
                className="size-5"
                strokeWidth={active ? 2.2 : 1.9}
              />
            ) : item.id === "chat" ? (
              <span className="relative flex items-center justify-center">
                <MessageCircle
                  className="size-5"
                  strokeWidth={active ? 2.2 : 1.9}
                />
                {unreadChatCount > 0 ? (
                  <span
                    aria-label={`${unreadChatCount} tin nhắn mới`}
                    className="absolute -top-1 -right-1.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-4 text-primary-fg tabular-nums"
                  >
                    {unreadChatCount > 9 ? "9+" : unreadChatCount}
                  </span>
                ) : null}
              </span>
            ) : (
              <SlidersHorizontal
                className="size-5"
                strokeWidth={active ? 2.2 : 1.9}
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}
