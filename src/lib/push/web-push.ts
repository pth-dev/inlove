import {
  sendNotification,
  setVapidDetails,
  type PushSubscription,
} from "web-push";
import { createClient } from "@/lib/supabase/server";

function getVapidConfig(): {
  publicKey: string;
  privateKey: string;
  subject: string;
} | null {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject =
    process.env.VAPID_SUBJECT?.trim() || "mailto:inlove@example.com";

  if (!publicKey || !privateKey) {
    return null;
  }

  return { publicKey, privateKey, subject };
}

export interface PartnerPushPayload {
  coupleId: string;
  senderId: string;
  title: string;
  body: string;
  url?: string;
  tag?: string;
  image?: string;
}

/**
 * Gửi Web Push Notification cho nửa kia trong cùng couple.
 * Không ném lỗi ra ngoài để không bao giờ làm gián đoạn thao tác gửi ảnh/tin nhắn.
 */
export async function sendPartnerPush(
  payload: PartnerPushPayload,
): Promise<void> {
  const vapid = getVapidConfig();
  if (!vapid) return;

  try {
    setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);

    const supabase = await createClient();
    const { data: partner } = await supabase
      .from("profiles")
      .select("id, push_subscription")
      .eq("couple_id", payload.coupleId)
      .neq("id", payload.senderId)
      .maybeSingle();

    const sub = partner?.push_subscription as PushSubscription | null;
    if (!sub || !sub.endpoint) return;

    await sendNotification(
      sub,
      JSON.stringify({
        title: payload.title,
        body: payload.body,
        url: payload.url ?? "/",
        tag: payload.tag ?? "inlove-event",
        ...(payload.image ? { image: payload.image } : {}),
      }),
    );
  } catch (err: unknown) {
    // Nếu subscription hết hạn (404 / 410), bỏ qua êm ái
    const statusCode =
      typeof err === "object" && err !== null && "statusCode" in err
        ? (err as { statusCode?: number }).statusCode
        : undefined;
    if (statusCode === 404 || statusCode === 410) {
      return;
    }
  }
}
