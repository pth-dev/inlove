import { createClient } from "@/lib/supabase/server";
import type { ReactionKey } from "@/features/locket/lib/reactions";
import type {
  LocketMember,
  LocketPhotoDetail,
  LocketPhotoItem,
  PhotoMediaType,
  PhotoMessageItem,
  PhotoReactionItem,
} from "./types";

const SIGNED_URL_TTL_SECONDS = 60 * 60;

export async function getCouplePhotos(
  coupleId: string,
  members: LocketMember[],
  limit = 60,
): Promise<LocketPhotoItem[]> {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("photos")
    .select("*")
    .eq("couple_id", coupleId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (!rows || rows.length === 0) {
    return [];
  }

  const photoIds = rows.map((r) => r.id);
  const allPaths: string[] = [];
  for (const r of rows) {
    allPaths.push(r.image_path);
    if (r.video_path) {
      allPaths.push(r.video_path);
    }
  }

  const [{ data: signedList }, { data: reactionRows }] = await Promise.all([
    supabase.storage
      .from("photos")
      .createSignedUrls(allPaths, SIGNED_URL_TTL_SECONDS),
    supabase
      .from("reactions")
      .select("photo_id, reaction_key")
      .in("photo_id", photoIds)
      .order("created_at", { ascending: false })
      .limit(300),
  ]);

  const urlByPath = new Map<string, string>();
  (signedList ?? []).forEach((item) => {
    if (item.path && item.signedUrl) {
      urlByPath.set(item.path, item.signedUrl);
    }
  });

  const reactionsByPhoto = new Map<string, string[]>();
  for (const r of reactionRows ?? []) {
    const list = reactionsByPhoto.get(r.photo_id) ?? [];
    if (list.length < 5 && !list.includes(r.reaction_key)) {
      list.push(r.reaction_key);
      reactionsByPhoto.set(r.photo_id, list);
    }
  }
  const memberById = new Map(members.map((m) => [m.id, m]));

  return rows.map((row) => {
    const sender = memberById.get(row.sender_id);
    const mediaType: PhotoMediaType =
      row.media_type === "live_video" && row.video_path
        ? "live_video"
        : "image";
    const recentReactions = reactionsByPhoto.get(row.id) ?? [];

    return {
      id: row.id,
      coupleId: row.couple_id,
      senderId: row.sender_id,
      senderName: sender?.displayName ?? "Người ấy",
      senderAvatar: sender?.avatarUrl ?? null,
      imagePath: row.image_path,
      signedUrl: urlByPath.get(row.image_path) ?? "",
      mediaType,
      videoPath: row.video_path ?? null,
      signedVideoUrl: row.video_path
        ? (urlByPath.get(row.video_path) ?? null)
        : null,
      caption: row.caption,
      createdAt: row.created_at,
      hasReaction: recentReactions.length > 0,
      recentReactions,
    };
  });
}

export async function getPhotoDetail(
  coupleId: string,
  photoId: string,
  members: LocketMember[],
): Promise<LocketPhotoDetail | null> {
  const supabase = await createClient();
  const { data: row } = await supabase
    .from("photos")
    .select("*")
    .eq("id", photoId)
    .eq("couple_id", coupleId)
    .maybeSingle();

  if (!row) return null;

  const paths = row.video_path
    ? [row.image_path, row.video_path]
    : [row.image_path];

  const [{ data: signedList }, { data: reactionRows }, { data: messageRows }] =
    await Promise.all([
      supabase.storage
        .from("photos")
        .createSignedUrls(paths, SIGNED_URL_TTL_SECONDS),
      supabase
        .from("reactions")
        .select("*")
        .eq("photo_id", row.id)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("messages")
        .select("*")
        .eq("photo_id", row.id)
        .order("created_at", { ascending: true })
        .limit(100),
    ]);

  const urlByPath = new Map<string, string>();
  (signedList ?? []).forEach((item) => {
    if (item.path && item.signedUrl) {
      urlByPath.set(item.path, item.signedUrl);
    }
  });

  const memberById = new Map(members.map((m) => [m.id, m]));
  const sender = memberById.get(row.sender_id);

  const reactions: PhotoReactionItem[] = (reactionRows ?? []).map((r) => ({
    id: r.id,
    photoId: r.photo_id,
    userId: r.user_id,
    reactionKey: r.reaction_key as ReactionKey,
    createdAt: r.created_at,
  }));

  const messages: PhotoMessageItem[] = (messageRows ?? []).map((m) => ({
    id: m.id,
    coupleId: m.couple_id ?? coupleId,
    photoId: m.photo_id,
    userId: m.user_id,
    senderName: memberById.get(m.user_id)?.displayName ?? "Người ấy",
    content: m.content,
    createdAt: m.created_at,
  }));

  const mediaType: PhotoMediaType =
    row.media_type === "live_video" && row.video_path ? "live_video" : "image";

  return {
    photo: {
      id: row.id,
      coupleId: row.couple_id,
      senderId: row.sender_id,
      senderName: sender?.displayName ?? "Người ấy",
      senderAvatar: sender?.avatarUrl ?? null,
      imagePath: row.image_path,
      signedUrl: urlByPath.get(row.image_path) ?? "",
      mediaType,
      videoPath: row.video_path ?? null,
      signedVideoUrl: row.video_path
        ? (urlByPath.get(row.video_path) ?? null)
        : null,
      caption: row.caption,
      createdAt: row.created_at,
      hasReaction: reactions.length > 0,
      recentReactions: Array.from(
        new Set(reactions.map((r) => r.reactionKey)),
      ).slice(0, 5),
    },
    reactions,
    messages,
  };
}

export async function getCoupleChatMessages(
  coupleId: string,
  members: LocketMember[],
  limit = 150,
): Promise<PhotoMessageItem[]> {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("messages")
    .select("*")
    .eq("couple_id", coupleId)
    .order("created_at", { ascending: true })
    .limit(limit);

  const memberById = new Map(members.map((m) => [m.id, m]));

  return (rows ?? []).map((m) => ({
    id: m.id,
    coupleId: m.couple_id,
    photoId: m.photo_id,
    userId: m.user_id,
    senderName: memberById.get(m.user_id)?.displayName ?? "Người ấy",
    content: m.content,
    createdAt: m.created_at,
  }));
}
