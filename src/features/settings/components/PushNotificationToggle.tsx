"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui";
import {
  clearPushSubscriptionAction,
  savePushSubscriptionAction,
} from "@/features/settings/actions";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const output = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

export function PushNotificationToggle() {
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() ?? "";
  const [status, setStatus] = useState<
    "checking" | "unsupported" | "unconfigured" | "enabled" | "disabled"
  >("checking");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function inspect() {
      if (!vapidPublicKey) {
        if (active) setStatus("unconfigured");
        return;
      }
      if (
        typeof window === "undefined" ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        if (active) setStatus("unsupported");
        return;
      }

      try {
        const reg = await navigator.serviceWorker.getRegistration("/sw.js");
        const sub = reg ? await reg.pushManager.getSubscription() : null;
        if (active) {
          setStatus(sub ? "enabled" : "disabled");
        }
      } catch {
        if (active) setStatus("disabled");
      }
    }
    void inspect();
    return () => {
      active = false;
    };
  }, [vapidPublicKey]);

  const handleEnable = async () => {
    setMessage(null);
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setMessage("Bạn đã từ chối quyền thông báo trên trình duyệt.");
        setBusy(false);
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });

      const res = await savePushSubscriptionAction(sub.toJSON());
      if (res.error) {
        setMessage(res.error);
        setBusy(false);
        return;
      }

      setStatus("enabled");
      setMessage("Đã bật thông báo đẩy cho thiết bị này.");
    } catch (err) {
      setMessage(
        err instanceof Error
          ? err.message
          : "Không thể bật thông báo. Trên iPhone hãy Thêm vào Màn hình chính trước.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async () => {
    setMessage(null);
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      if (sub) {
        await sub.unsubscribe();
      }
      await clearPushSubscriptionAction();
      setStatus("disabled");
      setMessage("Đã tắt thông báo đẩy trên thiết bị này.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2 rounded-card bg-text/[0.06] p-3.5 backdrop-blur-md">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {status === "enabled" ? (
            <Bell className="size-4 text-accent" strokeWidth={2} />
          ) : (
            <BellOff className="size-4 text-text-muted" strokeWidth={2} />
          )}
          <span className="text-body-sm font-bold text-text">
            Thông báo đẩy (PWA)
          </span>
        </div>

        {status === "enabled" ? (
          <Button
            variant="secondary"
            size="md"
            loading={busy}
            onClick={() => void handleDisable()}
          >
            Tắt
          </Button>
        ) : status === "disabled" ? (
          <Button
            variant="primary"
            size="md"
            loading={busy}
            onClick={() => void handleEnable()}
          >
            Bật thông báo
          </Button>
        ) : null}
      </div>

      <p className="text-caption text-text-muted">
        {status === "unconfigured"
          ? "Chưa cấu hình VAPID key trong biến môi trường. Sau khi deploy HTTPS và thêm VAPID key, bạn có thể bật thông báo tại đây."
          : status === "unsupported"
            ? "Trình duyệt hiện tại chưa hỗ trợ Web Push. Trên iPhone (iOS 16.4+), hãy bấm Chia sẻ -> Thêm vào Màn hình chính rồi mở lại từ biểu tượng Inlove."
            : "Nhận thông báo ngay khi người ấy gửi ảnh mới, thả cảm xúc hoặc nhắn tin."}
      </p>

      {message ? (
        <p className="text-caption font-medium text-accent">{message}</p>
      ) : null}
    </div>
  );
}
