"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  LocketCheckIcon,
  LocketCopyIcon,
  LocketFlipIcon,
  LocketHeartIcon,
  LocketLogoutIcon,
  LocketShareIcon,
} from "@/components/icons/LocketIcons";
import { Button, IconButton, Pill } from "@/components/ui";
import {
  regenerateInviteAction,
  signOutAction,
} from "@/features/couple/actions";
import { createClient } from "@/lib/supabase/client";

export interface InviteLinkCardProps {
  displayName: string;
  coupleId: string;
  initialToken: string;
  siteUrl: string;
}

export function InviteLinkCard({
  displayName,
  coupleId,
  initialToken,
  siteUrl,
}: InviteLinkCardProps) {
  const router = useRouter();
  const [token, setToken] = useState(initialToken);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const fullUrl = `${siteUrl.replace(/\/$/, "")}/join/${token}`;
  const displayUrl = fullUrl.replace(/^https?:\/\//, "");

  // Tự động chuyển sang màn hình chính ngay khi người ấy chấp nhận link mời
  // Lắng nghe UPDATE trên bảng `couples` (theo khóa chính `id`) + kiểm tra lại khi quay lại tab
  useEffect(() => {
    let active = true;
    let supabase: ReturnType<typeof createClient> | null = null;

    const goHome = () => {
      if (!active) return;
      router.replace("/");
      router.refresh();
    };

    const checkPaired = async () => {
      if (!active || !supabase) return;
      const { data } = await supabase
        .from("couples")
        .select("invite_token")
        .eq("id", coupleId)
        .maybeSingle();

      if (data && data.invite_token === null) {
        goHome();
      }
    };

    try {
      supabase = createClient();

      const channel = supabase
        .channel(`couple-paired-${coupleId}`)
        .on("broadcast", { event: "paired" }, () => {
          goHome();
        })
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "couples",
            filter: `id=eq.${coupleId}`,
          },
          (payload) => {
            const nextToken = (payload.new as { invite_token?: string | null })
              ?.invite_token;
            if (nextToken === null) {
              goHome();
            }
          },
        )
        .subscribe();

      // Kiểm tra ngay lúc mount phòng trường hợp người kia vừa bấm xong
      void checkPaired();

      const handleVisibility = () => {
        if (document.visibilityState === "visible") {
          void checkPaired();
        }
      };

      document.addEventListener("visibilitychange", handleVisibility);
      window.addEventListener("focus", handleVisibility);
      window.addEventListener("online", handleVisibility);

      // Dự phòng nhẹ mỗi 2.5 giây nếu thiết bị di động tạm ngắt WebSocket
      const intervalId = window.setInterval(() => {
        if (document.visibilityState === "visible") {
          void checkPaired();
        }
      }, 2500);

      return () => {
        active = false;
        document.removeEventListener("visibilitychange", handleVisibility);
        window.removeEventListener("focus", handleVisibility);
        window.removeEventListener("online", handleVisibility);
        window.clearInterval(intervalId);
        if (supabase) {
          void supabase.removeChannel(channel);
        }
      };
    } catch {
      return undefined;
    }
  }, [coupleId, router]);

  const handleCopy = async () => {
    setError(null);
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(fullUrl);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Không thể sao chép tự động. Bạn hãy giữ vào link để chép.");
    }
  };

  const handleShare = async () => {
    setError(null);
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "Kết nối với mình trên Inlove",
          text: "Mở link này để kết nối đôi trên Inlove nhé",
          url: fullUrl,
        });
        return;
      } catch {
        // Người dùng hủy sheet chia sẻ — fallback copy
      }
    }
    await handleCopy();
  };

  const handleRegenerate = () => {
    setError(null);
    startTransition(async () => {
      const result = await regenerateInviteAction();
      if (result.error) {
        setError(result.error);
      } else if (result.token) {
        setToken(result.token);
      }
    });
  };

  return (
    <div className="flex h-full flex-col justify-between gap-3 py-3">
      <div className="flex shrink-0 flex-col items-center gap-2 text-center">
        <Pill tone="default">Đã đăng nhập • {displayName}</Pill>

        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-[10px] bg-accent text-accent-fg">
            <LocketHeartIcon className="size-4" />
          </span>
          <span className="text-title-lg font-extrabold tracking-tight text-text">
            Inlove
          </span>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4">
        <div className="relative flex h-36 w-full items-center justify-center">
          <div className="size-28 -translate-x-6 -rotate-6 overflow-hidden rounded-card border border-border bg-surface shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/preview/coffee.svg"
              alt="Khoảnh khắc 1"
              className="size-full object-cover"
            />
          </div>
          <div className="size-28 translate-x-6 rotate-6 overflow-hidden rounded-card border border-border bg-surface shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/preview/sunset.svg"
              alt="Khoảnh khắc 2"
              className="size-full object-cover"
            />
          </div>
          <span className="absolute flex size-11 items-center justify-center rounded-full bg-accent text-accent-fg">
            <LocketHeartIcon className="size-5" />
          </span>
        </div>

        <div className="space-y-1 text-center">
          <h1 className="text-title font-bold text-text">
            Kết nối với người ấy
          </h1>
          <p className="text-body-sm text-text-muted">
            Gửi link này cho người yêu của bạn. Link chỉ dùng được đúng 1 lần.
          </p>
        </div>

        <div className="flex w-full items-center justify-between gap-2 rounded-full bg-surface py-1.5 pr-1.5 pl-4">
          <span className="truncate text-body-sm font-medium text-text">
            {displayUrl}
          </span>
          <IconButton
            label={copied ? "Đã sao chép link" : "Sao chép link mời"}
            onClick={handleCopy}
            variant="ghost"
            icon={
              copied ? (
                <LocketCheckIcon className="size-5 text-success" />
              ) : (
                <LocketCopyIcon className="size-5" />
              )
            }
          />
        </div>

        {error ? (
          <p className="text-center text-caption text-danger">{error}</p>
        ) : null}
      </div>

      <div className="flex shrink-0 flex-col gap-2">
        <Button
          size="lg"
          fullWidth
          onClick={handleShare}
          icon={<LocketShareIcon className="size-5" />}
        >
          {copied ? "Đã sao chép link" : "Chia sẻ link"}
        </Button>

        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="ghost"
            fullWidth
            loading={isPending}
            onClick={handleRegenerate}
            icon={<LocketFlipIcon className="size-4" />}
          >
            Tạo link mới
          </Button>
          <Button
            variant="ghost"
            fullWidth
            onClick={() => startTransition(() => signOutAction())}
            icon={<LocketLogoutIcon className="size-4" />}
          >
            Đăng xuất
          </Button>
        </div>
      </div>
    </div>
  );
}
