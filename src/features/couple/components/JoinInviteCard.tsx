"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Heart } from "lucide-react";
import { Avatar, Button, Pill } from "@/components/ui";
import { acceptInviteAction } from "@/features/couple/actions";
import { createClient } from "@/lib/supabase/client";
import { EmailAuthForm } from "./EmailAuthForm";

export interface JoinInviteCardProps {
  token: string;
  isValid: boolean;
  inviterName: string | null;
  inviterAvatar: string | null;
  isSignedIn: boolean;
  currentUserName: string | null;
}

export function JoinInviteCard({
  token,
  isValid,
  inviterName,
  inviterAvatar,
  isSignedIn,
  currentUserName,
}: JoinInviteCardProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!isValid) {
    return (
      <div className="flex h-full flex-col items-center justify-between py-6 text-center">
        <div className="flex items-center gap-1.5">
          <span className="text-title-lg font-extrabold tracking-tight text-text">
            Inlove
          </span>
          <Heart className="size-6 fill-love text-love" strokeWidth={2} />
        </div>

        <div className="flex flex-col items-center gap-3 px-2">
          <span className="flex size-14 items-center justify-center rounded-full bg-surface border border-border text-danger">
            <AlertCircle className="size-7" strokeWidth={2} />
          </span>
          <h1 className="text-title text-text">Link mời không còn hiệu lực</h1>
          <p className="text-body-sm text-text-muted">
            Link này đã được sử dụng hoặc đã bị thay thế bằng link mới. Hãy nhờ
            người ấy gửi lại link mới nhất.
          </p>
        </div>

        <Link href="/login" className="w-full">
          <Button variant="secondary" size="lg" fullWidth>
            Về trang đăng nhập
          </Button>
        </Link>
      </div>
    );
  }

  const handleAccept = () => {
    setError(null);
    startTransition(async () => {
      const result = await acceptInviteAction(token);
      if (result.error) {
        setError(result.error);
        return;
      }

      // Bắn sự kiện Realtime Broadcast tức thì để máy người mời nhảy trang ngay lập tức
      if (result.coupleId) {
        try {
          const supabase = createClient();
          const channel = supabase.channel(`couple-paired-${result.coupleId}`);
          await new Promise<void>((resolve) => {
            const timeout = window.setTimeout(resolve, 600);
            channel.subscribe((status) => {
              if (status === "SUBSCRIBED") {
                void channel
                  .send({
                    type: "broadcast",
                    event: "paired",
                    payload: { coupleId: result.coupleId },
                  })
                  .finally(() => {
                    window.clearTimeout(timeout);
                    resolve();
                  });
              }
            });
          });
          await supabase.removeChannel(channel);
        } catch {
          // Bỏ qua lỗi broadcast, máy kia vẫn có postgres_changes + kiểm tra dự phòng
        }
      }

      router.replace("/");
      router.refresh();
    });
  };

  return (
    <div className="flex h-full flex-col justify-between gap-4 py-4">
      <div className="flex shrink-0 flex-col items-center gap-2 text-center">
        {isSignedIn && currentUserName ? (
          <Pill tone="default">Đã đăng nhập • {currentUserName}</Pill>
        ) : null}
        <div className="flex items-center gap-1.5">
          <span className="text-title-lg font-extrabold tracking-tight text-text">
            Inlove
          </span>
          <Heart className="size-6 fill-love text-love" strokeWidth={2} />
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <div className="relative">
          <Avatar
            src={inviterAvatar}
            name={inviterName ?? "Người ấy"}
            size="xl"
            ring="love"
          />
          <span className="absolute -right-1 -bottom-1 flex size-8 items-center justify-center rounded-full bg-love-soft border border-love/40 shadow-glow-love">
            <Heart className="size-4 fill-love text-love" strokeWidth={2} />
          </span>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-title-lg text-text">
            {inviterName ?? "Người ấy"} mời bạn kết nối
          </h1>
          <p className="text-body-sm text-text-muted">
            Không gian riêng tư chỉ dành cho hai người — chia sẻ ảnh khoảnh khắc
            và đếm ngày yêu cùng nhau.
          </p>
        </div>

        {error ? (
          <p className="text-center text-caption text-danger">{error}</p>
        ) : null}
      </div>

      <div className="flex shrink-0 flex-col gap-2">
        {isSignedIn ? (
          <Button
            size="lg"
            fullWidth
            loading={isPending}
            onClick={handleAccept}
            icon={<Heart className="size-5" strokeWidth={2} />}
          >
            Kết nối ngay
          </Button>
        ) : (
          <EmailAuthForm nextPath={`/join/${token}`} />
        )}
      </div>
    </div>
  );
}
