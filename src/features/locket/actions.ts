"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sendPartnerPush } from "@/lib/push/web-push";
import { createClient } from "@/lib/supabase/server";

const createPhotoSchema = z.object({
  imagePath: z.string().trim().min(5).max(300),
  mediaType: z.enum(["image", "live_video"]).optional().default("image"),
  videoPath: z.string().trim().min(5).max(300).optional().nullable(),
  caption: z
    .string()
    .trim()
    .max(140, "Chú thích tối đa 140 ký tự")
    .optional()
    .nullable(),
});

const reactionSchema = z.object({
  photoId: z.string().uuid(),
  reactionKey: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_-]{1,32}$/, "Biểu tượng không hợp lệ"),
});

const messageSchema = z.object({
  photoId: z.string().uuid().optional().nullable(),
  content: z
    .string()
    .trim()
    .min(1, "Tin nhắn không được để trống")
    .max(500, "Tin nhắn tối đa 500 ký tự"),
});

export async function createPhotoRecordAction(input: {
  imagePath: string;
  mediaType?: "image" | "live_video";
  videoPath?: string | null;
  caption?: string | null;
}): Promise<{
  photoId?: string;
  signedUrl?: string;
  signedVideoUrl?: string | null;
  createdAt?: string;
  error?: string;
}> {
  const parsed = createPhotoSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Dữ liệu ảnh không hợp lệ",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Vui lòng đăng nhập lại." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("couple_id, nickname, display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.couple_id) {
    return { error: "Bạn chưa kết nối cặp đôi." };
  }

  const prefix = `${profile.couple_id}/`;
  if (!parsed.data.imagePath.startsWith(prefix)) {
    return { error: "Đường dẫn ảnh không hợp lệ." };
  }
  if (parsed.data.videoPath && !parsed.data.videoPath.startsWith(prefix)) {
    return { error: "Đường dẫn video không hợp lệ." };
  }

  const cleanCaption = parsed.data.caption?.trim() || null;

  const { data: inserted, error } = await supabase
    .from("photos")
    .insert({
      couple_id: profile.couple_id,
      sender_id: user.id,
      image_path: parsed.data.imagePath,
      media_type: parsed.data.mediaType,
      video_path: parsed.data.videoPath ?? null,
      caption: cleanCaption,
    })
    .select("id, created_at, image_path, video_path")
    .single();

  if (error || !inserted) {
    return { error: error?.message ?? "Không thể lưu ảnh." };
  }

  const paths = inserted.video_path
    ? [inserted.image_path, inserted.video_path]
    : [inserted.image_path];

  const { data: signedList } = await supabase.storage
    .from("photos")
    .createSignedUrls(paths, 60 * 60);

  const urlMap = new Map<string, string>();
  for (const item of signedList ?? []) {
    if (item.path && item.signedUrl) {
      urlMap.set(item.path, item.signedUrl);
    }
  }

  revalidatePath("/");
  revalidatePath("/history");

  const senderLabel = profile.nickname || profile.display_name || "Người ấy";
  const signedThumb = urlMap.get(inserted.image_path) ?? "";
  void sendPartnerPush({
    coupleId: profile.couple_id,
    senderId: user.id,
    title: `${senderLabel} vừa gửi ảnh mới`,
    body: cleanCaption ?? "Chạm để xem khoảnh khắc mới trên Inlove",
    url: `/?tab=moments&photo=${inserted.id}`,
    tag: "inlove-photo",
    image: signedThumb || undefined,
  });

  return {
    photoId: inserted.id,
    signedUrl: signedThumb,
    signedVideoUrl: inserted.video_path
      ? (urlMap.get(inserted.video_path) ?? null)
      : null,
    createdAt: inserted.created_at,
  };
}

export async function getSignedPhotoUrlAction(
  imagePath: string,
  videoPath?: string | null,
): Promise<{
  signedUrl?: string;
  signedVideoUrl?: string | null;
  error?: string;
}> {
  const supabase = await createClient();
  const paths = videoPath ? [imagePath, videoPath] : [imagePath];

  const { data, error } = await supabase.storage
    .from("photos")
    .createSignedUrls(paths, 60 * 60);

  if (error || !data) {
    return { error: error?.message ?? "Không thể tải ảnh." };
  }

  const map = new Map<string, string>();
  for (const item of data) {
    if (item.path && item.signedUrl) {
      map.set(item.path, item.signedUrl);
    }
  }

  const signedUrl = map.get(imagePath);
  if (!signedUrl) {
    return { error: "Không tìm thấy ảnh." };
  }

  return {
    signedUrl,
    signedVideoUrl: videoPath ? (map.get(videoPath) ?? null) : null,
  };
}

export async function sendReactionAction(input: {
  photoId: string;
  reactionKey: string;
}): Promise<{ id?: string; error?: string }> {
  const parsed = reactionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Reaction không hợp lệ." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Chưa đăng nhập." };

  const { data, error } = await supabase
    .from("reactions")
    .insert({
      photo_id: parsed.data.photoId,
      user_id: user.id,
      reaction_key: parsed.data.reactionKey,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Không thể gửi cảm xúc." };
  }

  const { data: senderProfile } = await supabase
    .from("profiles")
    .select("couple_id, nickname, display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (senderProfile?.couple_id) {
    const senderLabel =
      senderProfile.nickname || senderProfile.display_name || "Người ấy";
    void sendPartnerPush({
      coupleId: senderProfile.couple_id,
      senderId: user.id,
      title: `${senderLabel} đã thả cảm xúc`,
      body: "Người ấy vừa tương tác với khoảnh khắc của bạn",
      url: `/?tab=moments&photo=${parsed.data.photoId}`,
      tag: "inlove-reaction",
    });
  }

  return { id: data.id };
}

export async function sendMessageAction(input: {
  photoId?: string | null;
  content: string;
}): Promise<{ id?: string; createdAt?: string; error?: string }> {
  const parsed = messageSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Tin nhắn không hợp lệ.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Chưa đăng nhập." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("couple_id, nickname, display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.couple_id) {
    return { error: "Bạn chưa kết nối cặp đôi." };
  }

  const { data, error } = await supabase
    .from("messages")
    .insert({
      couple_id: profile.couple_id,
      photo_id: parsed.data.photoId ?? null,
      user_id: user.id,
      content: parsed.data.content,
    })
    .select("id, created_at")
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Không thể gửi tin nhắn." };
  }

  const senderLabel = profile.nickname || profile.display_name || "Người ấy";
  void sendPartnerPush({
    coupleId: profile.couple_id,
    senderId: user.id,
    title: `${senderLabel} vừa nhắn tin`,
    body: parsed.data.content.slice(0, 120),
    url: "/?tab=chat",
    tag: "inlove-chat",
  });

  return { id: data.id, createdAt: data.created_at };
}

export async function deletePhotoAction(
  photoId: string,
): Promise<{ ok?: boolean; error?: string }> {
  if (!z.string().uuid().safeParse(photoId).success) {
    return { error: "ID ảnh không hợp lệ." };
  }

  const supabase = await createClient();
  const { data: row } = await supabase
    .from("photos")
    .select("id, image_path, video_path")
    .eq("id", photoId)
    .maybeSingle();

  if (!row) return { error: "Không tìm thấy ảnh." };

  const { error } = await supabase.from("photos").delete().eq("id", photoId);
  if (error) return { error: error.message };

  const toRemove = row.video_path
    ? [row.image_path, row.video_path]
    : [row.image_path];
  await supabase.storage.from("photos").remove(toRemove);

  revalidatePath("/");
  revalidatePath("/history");
  return { ok: true };
}
